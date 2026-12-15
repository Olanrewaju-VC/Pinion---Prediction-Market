import { D } from "@pinion/money";
import type {
  EventInfo,
  EventMarket,
  InstrumentInfo,
  MarketGroup,
  Outcome,
  RawEvent,
  RawInstrument,
  RawTicker,
  Ticker,
} from "./types";

const nsToMs = (ns: number) => Math.floor(Number(ns) / 1e6);
const positive = (v: string | null | undefined) => (v && new D(v).gt(0) ? v : undefined);

// ---------- Normalisers ----------

export function normalizeEvent(raw: RawEvent): EventInfo {
  const m = raw.event_details?.metaData ?? {};
  return {
    symbol: raw.symbol,
    name: raw.name,
    startsAtMs: nsToMs(raw.event_date),
    endsAtMs: raw.event_end_date ? nsToMs(raw.event_end_date) : null,
    sport: m.SPORTS_GROUPING,
    league: m.LEAGUE,
    category: m.PREDICT_CATEGORY,
    eventType: m.PREDICT_EVENT_TYPE,
    venue: m.VENUE,
    home: m.HOME_PARTICIPANT,
    away: m.AWAY_PARTICIPANT,
    seriesSymbols: raw.series_symbols ?? [],
    lastUpdatedMs: nsToMs(raw.last_updated_time),
  };
}

/** Event details are embedded in every instrument, so an event page can be built from instruments alone. */
export function eventFromInstrument(raw: RawInstrument): EventInfo {
  const m = raw.event_details?.metaData ?? {};
  const start = m.EVENT_DATE ? Date.parse(m.EVENT_DATE) : raw.expiry_timestamp_ms;
  return {
    symbol: raw.underlying_symbol,
    name: m.NAME ?? raw.underlying_symbol,
    startsAtMs: Number.isNaN(start) ? raw.expiry_timestamp_ms : start,
    endsAtMs: null,
    sport: m.SPORTS_GROUPING,
    league: m.LEAGUE,
    category: m.PREDICT_CATEGORY,
    eventType: m.PREDICT_EVENT_TYPE,
    venue: m.VENUE,
    home: m.HOME_PARTICIPANT,
    away: m.AWAY_PARTICIPANT,
    seriesSymbols: [],
    lastUpdatedMs: raw.last_updated_time ? nsToMs(raw.last_updated_time) : 0,
  };
}

export function normalizeInstrument(raw: RawInstrument): InstrumentInfo {
  const m = raw.event_details?.metaData ?? {};
  const label = m.ALPHA_STRIKE ?? raw.display_name;
  return {
    symbol: raw.symbol,
    displayName: raw.display_name,
    eventSymbol: raw.underlying_symbol,
    tradable: raw.tradable,
    expiryMs: raw.expiry_timestamp_ms,
    priceTick: raw.price_tick_size ?? "0.01",
    qtyTick: raw.qty_tick_size ?? "0.01",
    label,
    participant: m.PARTICIPANT,
    contractType: m.PREDICT_CONTRACT_TYPE ?? "Other",
    period: m.PREDICT_PERIOD_TYPE ?? "Full-Game",
    outcomeType: m.PREDICT_OUTCOME_TYPE,
    marketId: m.PREDICT_MARKET_ID,
    nettingGroupId: raw.netting_group_id !== undefined ? String(raw.netting_group_id) : undefined,
    outcomeSlot: raw.outcome_slot,
    marginSellEnabled: raw.margin_sell_enabled ?? false,
    isCombo: m.FEED_TYPE === "COMBOS" || raw.symbol.includes(".COMBOS-"),
  };
}

export function normalizeTicker(raw: RawTicker): Ticker {
  return {
    symbol: raw.i,
    bid: positive(raw.b),
    ask: positive(raw.k),
    last: positive(raw.a),
    volumeContracts: raw.v ?? "0",
    volumeUsd: raw.vv ?? "0",
    change24h: raw.c ?? "0",
    updatedMs: raw.t,
  };
}

// ---------- Outcomes and groups ----------

const stripWin = (s: string) => s.replace(/\s+to win$/i, "");

function midpoint(bid?: string, ask?: string) {
  return bid && ask ? new D(bid).plus(ask).div(2).toFixed(4) : null;
}

export function buildOutcome(instrument: InstrumentInfo, ticker?: Ticker): Outcome {
  const buy = ticker?.ask ?? null;
  const sell = ticker?.bid ?? null;
  // The design shows "price · %" where % equals the price you would pay. Fall back gracefully.
  const prob = buy ?? ticker?.last ?? midpoint(ticker?.bid, ticker?.ask) ?? null;
  return {
    instrument,
    ticker,
    label: instrument.label,
    shortLabel: instrument.participant ?? stripWin(instrument.label),
    buyPriceUsd: buy,
    sellPriceUsd: sell,
    probability: prob ? new D(prob).toFixed(4) : null,
  };
}

const PERIOD_ORDER = ["Full-Game", "Full Game"];
export const isFullGame = (period: string) => PERIOD_ORDER.includes(period);
/** "Moneyline" (two-way) and "Moneyline (3-Way)" (win/draw/win) are the headline markets */
export const isMoneyline = (contractType: string) => contractType.startsWith("Moneyline");

function groupSort(a: MarketGroup, b: MarketGroup) {
  const rank = (g: MarketGroup) =>
    (isMoneyline(g.contractType) ? 0 : g.contractType === "Spread" ? 1 : g.contractType.startsWith("Total") ? 2 : 3) * 10 +
    (isFullGame(g.period) ? 0 : 5);
  return rank(a) - rank(b) || a.key.localeCompare(b.key);
}

/**
 * Display order inside a market. Events are named "Away @ Home" and the design lists them in that
 * order (e.g. Japan, Draw, Brazil), so Away comes first, Draw in the middle, Home last.
 */
const OUTCOME_ORDER: Record<string, number> = { Away: 0, Over: 0, Yes: 0, Draw: 1, Home: 2, Under: 2, No: 3 };
function outcomeSort(a: InstrumentInfo, b: InstrumentInfo) {
  if (a.outcomeSlot !== undefined && b.outcomeSlot !== undefined) return a.outcomeSlot - b.outcomeSlot;
  const rank = (i: InstrumentInfo) => OUTCOME_ORDER[i.outcomeType ?? ""] ?? 5;
  return rank(a) - rank(b) || a.label.localeCompare(b.label);
}

/**
 * Builds the markets of one event. Outcomes that share a netting group are the mutually exclusive
 * outcomes of one market. Combos (parlays) are left out in v1.
 */
export function buildEventMarket(event: EventInfo, instruments: InstrumentInfo[], tickers: Map<string, Ticker>): EventMarket {
  const buckets = new Map<string, InstrumentInfo[]>();
  for (const inst of instruments) {
    if (inst.isCombo || inst.eventSymbol !== event.symbol) continue;
    const key = inst.marketId ?? inst.nettingGroupId ?? `${inst.contractType}:${inst.period}:${inst.symbol}`;
    const list = buckets.get(key) ?? [];
    list.push(inst);
    buckets.set(key, list);
  }

  const groups: MarketGroup[] = [];
  for (const [key, insts] of buckets) {
    insts.sort(outcomeSort);
    const outcomes = insts.map((i) => buildOutcome(i, tickers.get(i.symbol)));
    const first = insts[0]!;
    groups.push({
      key,
      contractType: first.contractType,
      period: first.period,
      kind: outcomes.length === 2 ? "two-way" : outcomes.length > 2 ? "multi" : "single",
      outcomes,
      volumeUsd: outcomes.reduce((s, o) => s.plus(o.ticker?.volumeUsd ?? 0), new D(0)).toString(),
      tradable: outcomes.some((o) => o.instrument.tradable),
    });
  }
  groups.sort(groupSort);
  return { event, groups };
}

/** The headline market of an event (Moneyline, full game). */
export function primaryGroup(em: EventMarket): MarketGroup | undefined {
  return (
    em.groups.find((g) => isMoneyline(g.contractType) && isFullGame(g.period)) ??
    em.groups.find((g) => isMoneyline(g.contractType)) ??
    em.groups[0]
  );
}

/**
 * How NO works (PRD 6.2.1).
 * - Two-way market: NO on an outcome = BUY the other outcome of the same netting group.
 * - Three or more outcomes: no single instrument exists, so NO is not offered (null).
 *   Selling to open may allow it later; that is unconfirmed with Crypto.com.
 */
export function noLeg(group: MarketGroup, outcomeSymbol: string): Outcome | null {
  if (group.kind !== "two-way") return null;
  return group.outcomes.find((o) => o.instrument.symbol !== outcomeSymbol) ?? null;
}

export function isInPlay(event: EventInfo, now = Date.now(), windowMs = 6 * 3600_000) {
  return event.startsAtMs <= now && now < (event.endsAtMs ?? event.startsAtMs + windowMs);
}
