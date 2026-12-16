import { D } from "@pinion/money";
import type { PublicClient } from "../cryptocom/public-client";
import { createMarketData } from "../service";
import type {
  OrderAck,
  OrderRecord,
  PlaceOrderRequest,
  TradingGateway,
} from "../trading";
import { validateOrder } from "../trading";
import type { PublicMarketData, RawBook, RawEvent, RawInstrument, RawTicker } from "../types";

// ---------------------------------------------------------------------------
// Mock public data. Produces the SAME raw shapes as the live API, so the real
// normalisation and grouping code is what gets exercised.
// ---------------------------------------------------------------------------

type Side = { label: string; participant: string; outcomeType: "Home" | "Away" | "Draw"; bid: string; ask: string };

type Spec = {
  eventSymbol: string;
  name: string;
  sport: string;
  league: string;
  /** minutes from "now" when the event starts (negative = already started) */
  startsInMin: number;
  venue?: string;
  /** PREDICT_MARKET_ID: production groups the outcomes of one market with this */
  group: string;
  contractType?: string;
  sides: Side[];
  volumeUsd: string;
};

const SPECS: Spec[] = [
  {
    eventSymbol: "TTEN-00068-261215-M",
    name: "Dawid Kotwica @ Wojciech Iwasyszyn",
    sport: "Table Tennis",
    league: "POLAND_TT_ELITE_SERIES_MEN",
    startsInMin: 45,
    group: "216872",
    volumeUsd: "946.00",
    sides: [
      { label: "Wojciech Iwasyszyn to win", participant: "Wojciech Iwasyszyn", outcomeType: "Home", bid: "0.47", ask: "0.49" },
      { label: "Dawid Kotwica to win", participant: "Dawid Kotwica", outcomeType: "Away", bid: "0.50", ask: "0.52" },
    ],
  },
  {
    eventSymbol: "TTEN-00067-261215-M",
    name: "Mariusz Baron @ Boguslaw Madej",
    sport: "Table Tennis",
    league: "POLAND_TT_ELITE_SERIES_MEN",
    startsInMin: -20,
    group: "216871",
    volumeUsd: "593.00",
    sides: [
      { label: "Boguslaw Madej to win", participant: "Boguslaw Madej", outcomeType: "Home", bid: "0.38", ask: "0.40" },
      { label: "Mariusz Baron to win", participant: "Mariusz Baron", outcomeType: "Away", bid: "0.59", ask: "0.61" },
    ],
  },
  {
    // Three-way football market: exercises "NO not available" in the UI
    eventSymbol: "FIFA-00001-260629-M",
    name: "Japan @ Brazil",
    sport: "Football",
    league: "FIFA",
    startsInMin: 60 * 24 * 30,
    group: "300001",
    contractType: "Moneyline (3-Way)",
    volumeUsd: "4533.00",
    sides: [
      { label: "Japan to win", participant: "Japan", outcomeType: "Away", bid: "0.21", ask: "0.22" },
      { label: "Draw", participant: "Draw", outcomeType: "Draw", bid: "0.06", ask: "0.07" },
      { label: "Brazil to win", participant: "Brazil", outcomeType: "Home", bid: "0.70", ask: "0.71" },
    ],
  },
  {
    eventSymbol: "FIFA-00001-260714-M",
    name: "Spain @ France",
    sport: "Football",
    league: "FIFA",
    startsInMin: 60 * 24 * 45,
    venue: "AT&T Stadium",
    group: "300002",
    volumeUsd: "8267.00",
    sides: [
      { label: "France to win", participant: "France", outcomeType: "Home", bid: "0.44", ask: "0.46" },
      { label: "Spain to win", participant: "Spain", outcomeType: "Away", bid: "0.52", ask: "0.54" },
    ],
  },
];

function build(now: number) {
  const events: RawEvent[] = [];
  const instruments: RawInstrument[] = [];
  const tickers: RawTicker[] = [];
  for (const s of SPECS) {
    const start = now + s.startsInMin * 60_000;
    const iso = new Date(start).toISOString();
    events.push({
      symbol: s.eventSymbol,
      name: s.name,
      series_symbols: [],
      event_date: start * 1e6,
      event_end_date: null,
      last_updated_time: now * 1e6,
      event_details: {
        eventName: s.name,
        metaData: { NAME: s.name, SPORTS_GROUPING: s.sport, LEAGUE: s.league, EVENT_DATE: iso, PREDICT_CATEGORY: "Sports", PREDICT_EVENT_TYPE: "Game" },
      },
    });
    s.sides.forEach((side, slot) => {
      const symbol = `NX.F.OPT.${s.eventSymbol}.O.1.${slot + 1}.20270615`;
      instruments.push({
        symbol,
        inst_type: "BINARY_OPTION",
        display_name: `${s.name} ; ${side.participant}`,
        tradable: true,
        expiry_timestamp_ms: start + 90 * 86_400_000,
        underlying_symbol: s.eventSymbol,
        price_tick_size: "0.01",
        qty_tick_size: "0.01",
        margin_buy_enabled: false,
        margin_sell_enabled: false,
        event_details: {
          metaData: {
            NAME: s.name,
            LEAGUE: s.league,
            SPORTS_GROUPING: s.sport,
            EVENT_DATE: iso,
            VENUE: s.venue ?? "",
            PARTICIPANT: side.participant,
            ALPHA_STRIKE: side.label,
            PREDICT_CATEGORY: "Sports",
            PREDICT_EVENT_TYPE: "Game",
            PREDICT_CONTRACT_TYPE: s.contractType ?? "Moneyline",
            PREDICT_MARKET_ID: s.group,
            PREDICT_OUTCOME_TYPE: side.outcomeType,
            PREDICT_MARKET_TYPE: "Game Line",
            PREDICT_PERIOD_TYPE: "Full-Game",
          },
        },
      });
      tickers.push({
        i: symbol,
        h: null,
        l: null,
        a: side.ask,
        v: "0",
        vv: (Number(s.volumeUsd) / s.sides.length).toFixed(2),
        c: "0",
        b: side.bid,
        k: side.ask,
        oi: "0",
        t: now,
      });
    });
  }
  return { events, instruments, tickers };
}

export function createMockPublicClient(opts: { now?: () => number } = {}): PublicClient {
  const clock = opts.now ?? Date.now;
  return {
    async getEvents(p = {}) {
      const { events } = build(clock());
      const data = events.filter(
        (e) =>
          (!p.SPORTS_GROUPING || e.event_details?.metaData?.SPORTS_GROUPING === p.SPORTS_GROUPING) &&
          (!p.LEAGUE || e.event_details?.metaData?.LEAGUE === p.LEAGUE),
      );
      return { data: data.slice(0, p.limit ?? 100) };
    },
    async getInstruments(p = {}) {
      const { instruments } = build(clock());
      const data = instruments.filter(
        (i) =>
          (!p.event_symbols || p.event_symbols.includes(i.underlying_symbol)) &&
          (!p.symbols || p.symbols.includes(i.symbol)) &&
          (!p.PREDICT_CONTRACT_TYPE || i.event_details?.metaData?.PREDICT_CONTRACT_TYPE === p.PREDICT_CONTRACT_TYPE),
      );
      return { data };
    },
    async getTickers(names) {
      const { tickers } = build(clock());
      return tickers.filter((t) => names.includes(t.i));
    },
    async getCandlesticks(name) {
      // Synthetic, so the chart and trade list can be seen without the live exchange.
      const { tickers } = build(clock());
      const t = tickers.find((x) => x.i === name);
      const base = Number(t?.k ?? 0.5);
      const now = clock();
      return Array.from({ length: 24 }, (_, n) => {
        const c = Math.min(0.97, Math.max(0.03, base + Math.sin(n / 3) * 0.06 - 0.02));
        return { t: now - (24 - n) * 3600_000, o: c.toFixed(2), h: (c + 0.02).toFixed(2), l: (c - 0.02).toFixed(2), c: c.toFixed(2), v: String(40 + n * 7) };
      });
    },
    async getTrades(name) {
      const { tickers } = build(clock());
      const t = tickers.find((x) => x.i === name);
      const base = Number(t?.k ?? 0.5);
      return Array.from({ length: 6 }, (_, n) => ({ d: String(n), t: clock() - n * 420_000, p: (base - (n % 2) * 0.01).toFixed(2), q: String(20 + n * 15), s: n % 2 ? "SELL" : "BUY", i: name }));
    },
    async getRiskParameters() {
      return { default_max_product_leverage_for_spot: "1.0" };
    },
    async getDepositInstruments() {
      return [{ symbol: "USD", inst_type: "CCY" }];
    },
    async getAnnouncements() {
      return [];
    },
    async getInsurance() {
      return {};
    },
    async getBook(name, depth = 10): Promise<RawBook> {
      const { tickers } = build(clock());
      const t = tickers.find((x) => x.i === name);
      const bid = t?.b ? new D(t.b) : new D("0.40");
      const ask = t?.k ? new D(t.k) : new D("0.60");
      const lvls = (start: InstanceType<typeof D>, dir: 1 | -1) =>
        Array.from({ length: Math.min(depth, 8) }, (_, n): [string, string] => [
          start.plus(new D("0.01").times(n * dir)).toFixed(2),
          String(120 + n * 85),
        ]);
      return { instrument_name: name, depth, data: [{ bids: lvls(bid, -1), asks: lvls(ask, 1), t: clock() }] };
    },
  };
}

// ---------------------------------------------------------------------------
// Mock trading: async order lifecycle, idempotent on clientOid (PRD R-T4, R-T5).
// ---------------------------------------------------------------------------

export class MockTradingGateway implements TradingGateway {
  private orders = new Map<string, OrderRecord>();
  private byClientOid = new Map<string, string>();
  private seq = 1_000;

  constructor(private readonly market: PublicMarketData) {}

  async placeOrder(req: PlaceOrderRequest): Promise<OrderAck> {
    validateOrder(req);
    const key = `${req.onBehalfOfAccountUuid}:${req.clientOid}`;
    const existing = this.byClientOid.get(key);
    if (existing) return { orderId: existing, clientOid: req.clientOid }; // double-tap safe

    const orderId = String(++this.seq);
    this.byClientOid.set(key, orderId);
    // REST ack only. The order is PENDING until advance() is called, like the real async flow.
    this.orders.set(orderId, {
      orderId,
      clientOid: req.clientOid,
      accountUuid: req.onBehalfOfAccountUuid,
      instrumentName: req.instrumentName,
      side: req.side,
      type: req.type,
      status: "PENDING",
      quantity: req.quantity,
      filledQuantity: "0",
      price: req.price,
    });
    return { orderId, clientOid: req.clientOid };
  }

  /** Simulates the exchange processing every pending order (accept, then fill or rest). */
  async advance() {
    for (const o of this.orders.values()) {
      if (o.status !== "PENDING") continue;
      const book = await this.market.getBook(o.instrumentName, 1);
      const bestAsk = book.asks[0]?.price;
      const bestBid = book.bids[0]?.price;
      const touch = o.side === "BUY" ? bestAsk : bestBid;
      if (!touch) {
        o.status = "REJECTED";
        o.rejectReason = "No liquidity";
        continue;
      }
      const crosses =
        o.type === "MARKET" ||
        (o.price !== undefined && (o.side === "BUY" ? new D(o.price).gte(touch) : new D(o.price).lte(touch)));
      if (crosses) {
        o.status = "FILLED";
        o.filledQuantity = o.quantity;
        o.avgFillPrice = touch;
      } else {
        o.status = "ACTIVE";
      }
    }
  }

  async cancelOrder(accountUuid: string, orderId: string) {
    const o = this.orders.get(orderId);
    if (!o || o.accountUuid !== accountUuid) return;
    if (o.status === "PENDING" || o.status === "NEW" || o.status === "ACTIVE") o.status = "CANCELED";
  }

  async getOrder(accountUuid: string, orderId: string) {
    const o = this.orders.get(orderId);
    return o && o.accountUuid === accountUuid ? { ...o } : null;
  }

  async getOpenOrders(accountUuid: string) {
    return [...this.orders.values()]
      .filter((o) => o.accountUuid === accountUuid && ["PENDING", "NEW", "ACTIVE"].includes(o.status))
      .map((o) => ({ ...o }));
  }
}

export function createMockExchange(opts: { now?: () => number } = {}) {
  const market = createMarketData(createMockPublicClient(opts));
  return { market, trading: new MockTradingGateway(market) };
}
