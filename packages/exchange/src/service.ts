import type { PublicClient } from "./cryptocom/public-client";
import {
  buildEventMarket,
  eventFromInstrument,
  isFullGame,
  normalizeEvent,
  normalizeInstrument,
  normalizeTicker,
} from "./markets";
import type { Book, Candle, EventMarket, Timeframe, Trade, ListMarketsOptions, PublicMarketData, Ticker } from "./types";

const chunk = <T>(arr: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};

/** An instrument must never show twice, whatever pages or filters it arrived through. */
function dedupeBySymbol<T extends { symbol: string }>(items: T[]): T[] {
  return [...new Map(items.map((i) => [i.symbol, i])).values()];
}

const EVENTS_PER_INSTRUMENT_CALL = 10; // documented maximum for event_symbols
const HEADLINE_CONTRACT_TYPES = ["Moneyline", "Moneyline (3-Way)"] as const;
const TICKERS_PER_CALL = 50;

/**
 * Turns the low-level public client into markets the UI can show.
 * The same code runs against the live API, the sandbox and the mock exchange.
 */
export function createMarketData(client: PublicClient): PublicMarketData {
  async function tickersFor(symbols: string[]): Promise<Map<string, Ticker>> {
    const batches = await Promise.all(chunk(symbols, TICKERS_PER_CALL).map((c) => client.getTickers(c)));
    const map = new Map<string, Ticker>();
    for (const t of batches.flat()) map.set(t.i, normalizeTicker(t));
    return map;
  }

  return {
    async listMarkets(opts: ListMarketsOptions = {}): Promise<EventMarket[]> {
      const now = opts.now ?? Date.now();
      const keepFrom = now - (opts.includeStartedWithinMs ?? 6 * 3600_000);

      const { data: rawEvents } = await client.getEvents({
        limit: Math.min(opts.limit ?? 100, 100),
        SPORTS_GROUPING: opts.sport,
        LEAGUE: opts.league,
        PREDICT_CATEGORY: opts.category,
      });
      const events = rawEvents
        .map(normalizeEvent)
        .filter((e) => e.startsAtMs >= keepFrom)
        .sort((a, b) => a.startsAtMs - b.startsAtMs);
      if (events.length === 0) return [];

      // An unfiltered call returns ~2 MB and hits the 1000-row cap (verified), so list views ask only
      // for the headline contract types. Football-style events use "Moneyline (3-Way)".
      const moneylineOnly = opts.moneylineOnly ?? true;
      const contractTypes: (string | undefined)[] = moneylineOnly ? [...HEADLINE_CONTRACT_TYPES] : [undefined];
      const instrumentPages = await Promise.all(
        chunk(
          events.map((e) => e.symbol),
          EVENTS_PER_INSTRUMENT_CALL,
        ).flatMap((syms) =>
          contractTypes.map((ct) =>
            client.getInstruments({
              event_symbols: syms,
              is_combo: false,
              inst_type: "BINARY_OPTION",
              PREDICT_CONTRACT_TYPE: ct,
              limit: 1000,
            }),
          ),
        ),
      );
      const instruments = dedupeBySymbol(instrumentPages.flatMap((p) => p.data).map(normalizeInstrument))
        // the list shows the full-game headline market only (halves and quarters live on the event page)
        .filter((i) => !moneylineOnly || isFullGame(i.period));
      const tickers = await tickersFor(instruments.filter((i) => i.tradable).map((i) => i.symbol));

      return events
        .map((e) =>
          buildEventMarket(
            e,
            instruments.filter((i) => i.eventSymbol === e.symbol),
            tickers,
          ),
        )
        .filter((em) => em.groups.length > 0);
    },

    async getEventMarket(eventSymbol: string): Promise<EventMarket | null> {
      const { data } = await client.getInstruments({
        event_symbols: [eventSymbol],
        is_combo: false,
        inst_type: "BINARY_OPTION",
        limit: 1000,
      });
      const first = data[0];
      if (!first) return null;
      const instruments = data.map(normalizeInstrument);
      const tickers = await tickersFor(instruments.filter((i) => i.tradable).map((i) => i.symbol));
      return buildEventMarket(eventFromInstrument(first), instruments, tickers);
    },

    async getCandles(symbol: string, timeframe: Timeframe = "1h"): Promise<Candle[]> {
      const rows = await client.getCandlesticks(symbol, timeframe);
      return rows
        .map((r) => ({ t: Number(r.t), open: String(r.o), high: String(r.h), low: String(r.l), close: String(r.c), volume: String(r.v ?? "0") }))
        .filter((c) => Number.isFinite(c.t) && Number.isFinite(Number(c.close)))
        .sort((a, b) => a.t - b.t);
    },

    async getTrades(symbol: string, count = 25): Promise<Trade[]> {
      const rows = await client.getTrades(symbol, count);
      return rows
        .map((r) => ({ t: Number(r.t), price: String(r.p), quantity: String(r.q), side: r.s === "BUY" || r.s === "SELL" ? (r.s as "BUY" | "SELL") : undefined }))
        .filter((x) => Number.isFinite(x.t) && Number.isFinite(Number(x.price)))
        .sort((a, b) => b.t - a.t);
    },

    async getBook(symbol: string, depth = 10): Promise<Book> {
      const raw = await client.getBook(symbol, depth);
      const snap = raw.data[0];
      const lvl = ([price, quantity]: [string, string]) => ({ price, quantity });
      return {
        symbol: raw.instrument_name,
        bids: (snap?.bids ?? []).map(lvl),
        asks: (snap?.asks ?? []).map(lvl),
        updatedMs: snap?.t ?? Date.now(),
      };
    },
  };
}
