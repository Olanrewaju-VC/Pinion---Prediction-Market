/**
 * Raw shapes are exactly what Crypto.com returns (verified on the live API, 2026-12-15).
 * Normalised shapes are what the rest of Pinion uses. Nothing outside this package should
 * touch a Raw* type.
 */

// ---------- Raw (wire) ----------

export type RawEvent = {
  symbol: string;
  series_symbols?: string[];
  name: string;
  description?: string;
  /** nanoseconds since epoch */
  event_date: number;
  event_end_date: number | null;
  last_updated_time: number;
  event_details?: { eventName?: string; metaData?: Record<string, string> };
};

export type RawInstrument = {
  symbol: string;
  inst_type: string;
  display_name: string;
  base_ccy?: string;
  quote_ccy?: string;
  price_tick_size?: string;
  qty_tick_size?: string;
  tradable: boolean;
  expiry_timestamp_ms: number;
  underlying_symbol: string;
  contract_size?: string;
  margin_buy_enabled?: boolean;
  margin_sell_enabled?: boolean;
  event_details?: { eventCode?: string; metaData?: Record<string, string> };
  /** Links the mutually exclusive outcomes of one market (observed: netting_type "MECR") */
  netting_group_id?: string | number;
  outcome_slot?: number;
  netting_type?: string;
  detail_product_type?: string;
  security_type?: string;
  security_sub_type?: string;
  last_updated_time?: number;
};

export type RawTicker = {
  /** instrument */
  i: string;
  /** 24h high, low, latest trade */
  h: string | null;
  l: string | null;
  a: string | null;
  /** volume in contracts, volume in USD */
  v: string;
  vv: string;
  /** 24h change */
  c: string;
  /** best bid, best ask */
  b: string | null;
  k: string | null;
  /** open interest */
  oi: string;
  t: number;
};

export type RawBook = {
  instrument_name: string;
  depth: number;
  data: Array<{ bids: [string, string][]; asks: [string, string][]; t: number }>;
};

// ---------- Normalised ----------

export type EventInfo = {
  symbol: string;
  name: string;
  startsAtMs: number;
  endsAtMs: number | null;
  sport?: string;
  league?: string;
  category?: string;
  eventType?: string;
  venue?: string;
  home?: string;
  away?: string;
  seriesSymbols: string[];
  lastUpdatedMs: number;
};

export type InstrumentInfo = {
  symbol: string;
  displayName: string;
  eventSymbol: string;
  tradable: boolean;
  expiryMs: number;
  priceTick: string;
  qtyTick: string;
  /** e.g. "Dawid Kotwica to win" */
  label: string;
  participant?: string;
  /** e.g. Moneyline, Spread, Total Points */
  contractType: string;
  /** e.g. Full-Game, 3rd Quarter */
  period: string;
  /** Home, Away, Draw, Over, Under, ... */
  outcomeType?: string;
  /**
   * Outcomes of one market share a PREDICT_MARKET_ID. This is what PRODUCTION returns
   * (verified 2026-12-15). `netting_group_id` / `outcome_slot` were seen only on the sandbox.
   */
  marketId?: string;
  nettingGroupId?: string;
  outcomeSlot?: number;
  /** Whether selling without holding a position may be allowed. Unconfirmed; see PRD 6.2.1. */
  marginSellEnabled: boolean;
  isCombo: boolean;
};

export type Ticker = {
  symbol: string;
  /** All prices are USD decimal strings. Undefined means no liquidity on that side. */
  bid?: string;
  ask?: string;
  last?: string;
  volumeContracts: string;
  volumeUsd: string;
  change24h: string;
  updatedMs: number;
};

export type BookLevel = { price: string; quantity: string };
export type Book = { symbol: string; bids: BookLevel[]; asks: BookLevel[]; updatedMs: number };

// ---------- Markets (what the UI shows) ----------

export type Outcome = {
  instrument: InstrumentInfo;
  ticker?: Ticker;
  label: string;
  shortLabel: string;
  /** What it costs to BUY one contract of this outcome now (best ask), USD */
  buyPriceUsd: string | null;
  /** What you would get SELLING one contract now (best bid), USD */
  sellPriceUsd: string | null;
  /** Fraction 0..1 shown as the implied probability. Best ask, else last trade, else mid. */
  probability: string | null;
};

export type MarketKind = "two-way" | "multi" | "single";

export type MarketGroup = {
  key: string;
  contractType: string;
  period: string;
  kind: MarketKind;
  outcomes: Outcome[];
  volumeUsd: string;
  tradable: boolean;
};

export type EventMarket = {
  event: EventInfo;
  groups: MarketGroup[];
};

// ---------- Adapter interfaces ----------

export type ListMarketsOptions = {
  /** How many events to read from the exchange (max 100 per page; default 100) */
  limit?: number;
  sport?: string;
  league?: string;
  category?: string;
  /** Include only the headline (Moneyline) markets. Default true for lists. */
  moneylineOnly?: boolean;
  /** Keep events that started up to this long ago (in play). Default 6 hours. */
  includeStartedWithinMs?: number;
  now?: number;
};

/** One price candle. Prices are USD per contract (0 to 1). */
export type Candle = { t: number; open: string; high: string; low: string; close: string; volume: string };
/** One executed trade. */
export type Trade = { t: number; price: string; quantity: string; side: "BUY" | "SELL" | undefined };
export type Timeframe = "1m" | "5m" | "15m" | "30m" | "1h" | "4h" | "1D";

export interface PublicMarketData {
  getCandles(instrumentSymbol: string, timeframe?: Timeframe): Promise<Candle[]>;
  getTrades(instrumentSymbol: string, count?: number): Promise<Trade[]>;
  listMarkets(opts?: ListMarketsOptions): Promise<EventMarket[]>;
  getEventMarket(eventSymbol: string): Promise<EventMarket | null>;
  getBook(instrumentSymbol: string, depth?: number): Promise<Book>;
}
