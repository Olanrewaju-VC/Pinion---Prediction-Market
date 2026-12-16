import type { RawBook, RawEvent, RawInstrument, RawTicker } from "../types";

export const BASE_URLS = {
  /** Real public market data. No API key needed. */
  "live-public": "https://api.crypto.com/fcm/v1",
  /** UAT sandbox */
  sandbox: "https://uat-api.3ona.co/fcm/v1",
} as const;

export class ExchangeError extends Error {
  constructor(
    message: string,
    readonly code: number,
    readonly method: string,
  ) {
    super(`${method}: ${message} (code ${code})`);
    this.name = "ExchangeError";
  }
}

export type PublicClientOptions = {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  /** Next.js data-cache seconds. Ignored outside Next.js. */
  revalidate?: number;
  timeoutMs?: number;
};

export type GetEventsParams = {
  limit?: number;
  cursor?: string;
  since?: number;
  SPORTS_GROUPING?: string;
  LEAGUE?: string;
  PREDICT_CATEGORY?: string;
  PREDICT_EVENT_TYPE?: string;
};

export type GetInstrumentsParams = {
  event_symbols?: string[];
  symbols?: string[];
  PREDICT_CONTRACT_TYPE?: string;
  is_combo?: boolean;
  inst_type?: string;
  limit?: number;
  cursor?: string;
};

/** Minimal low-level client. Public endpoints are GET and need no authentication. */
export interface PublicClient {
  getEvents(p?: GetEventsParams): Promise<{ data: RawEvent[]; nextCursor?: string }>;
  getInstruments(p?: GetInstrumentsParams): Promise<{ data: RawInstrument[]; nextCursor?: string }>;
  getTickers(instrumentNames: string[]): Promise<RawTicker[]>;
  getBook(instrumentName: string, depth?: number): Promise<RawBook>;
  getCandlesticks(instrumentName: string, timeframe?: string): Promise<Array<Record<string, unknown>>>;
  getTrades(instrumentName: string, count?: number): Promise<Array<Record<string, unknown>>>;
  /** Account-wide settings, such as leverage limits. Shape is the exchange's own. */
  getRiskParameters(): Promise<Record<string, unknown>>;
  /** Currencies the exchange accepts as deposits. */
  getDepositInstruments(): Promise<Array<Record<string, unknown>>>;
  /** Exchange notices. Currently answers with an internal error on the exchange side, so callers must expect a failure. */
  getAnnouncements(): Promise<Array<Record<string, unknown>>>;
  getInsurance(instrumentName: string): Promise<Record<string, unknown>>;
}

type Envelope<T> = { id?: number; method?: string; code: number; message?: string; result?: T };

export function createPublicClient(opts: PublicClientOptions): PublicClient {
  const f = opts.fetchImpl ?? fetch;
  const base = opts.baseUrl.replace(/\/$/, "");

  async function call<T>(method: string, params: Record<string, string | number | boolean | undefined>): Promise<T> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, String(v));
    const url = `${base}/${method}${qs.size ? `?${qs}` : ""}`;

    let lastErr: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await f(url, {
          headers: { accept: "application/json" },
          signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
          ...(opts.revalidate !== undefined ? ({ next: { revalidate: opts.revalidate } } as object) : {}),
        });
        if (res.status === 429 || res.status >= 500) {
          lastErr = new ExchangeError(`HTTP ${res.status}`, res.status, method);
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        const json = (await res.json()) as Envelope<T>;
        if (json.code !== 0 || json.result === undefined) {
          throw new ExchangeError(json.message ?? "request failed", json.code, method);
        }
        return json.result;
      } catch (e) {
        if (e instanceof ExchangeError) throw e;
        lastErr = e;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
  }

  return {
    async getEvents(p = {}) {
      const r = await call<{ data: RawEvent[]; next_cursor?: string }>("public/get-events", { ...p });
      return { data: r.data, nextCursor: r.next_cursor };
    },
    async getInstruments(p = {}) {
      const { event_symbols, symbols, ...rest } = p;
      const r = await call<{ data: RawInstrument[]; next_cursor?: string }>("public/get-instruments", {
        ...rest,
        event_symbols: event_symbols?.join(","),
        symbols: symbols?.join(","),
      });
      return { data: r.data, nextCursor: r.next_cursor };
    },
    async getTickers(names) {
      if (names.length === 0) return [];
      const r = await call<{ data: RawTicker[] }>("public/get-tickers", { instrument_names: names.join(",") });
      return r.data;
    },
    async getBook(name, depth = 10) {
      return call<RawBook>("public/get-book", { instrument_name: name, depth });
    },
    async getCandlesticks(name, timeframe = "1m") {
      const r = await call<{ data?: Array<Record<string, unknown>> }>("public/get-candlestick", { instrument_name: name, timeframe });
      return r.data ?? [];
    },
    async getTrades(name, count = 25) {
      const r = await call<{ data?: Array<Record<string, unknown>> }>("public/get-trades", { instrument_name: name, count });
      return r.data ?? [];
    },
    async getRiskParameters() {
      return call<Record<string, unknown>>("public/get-risk-parameters", {});
    },
    async getDepositInstruments() {
      return call<Array<Record<string, unknown>>>("public/get-deposit-instruments", {});
    },
    async getAnnouncements() {
      const r = await call<Array<Record<string, unknown>> | { data?: Array<Record<string, unknown>> }>("public/get-announcements", {});
      return Array.isArray(r) ? r : (r.data ?? []);
    },
    async getInsurance(name) {
      return call<Record<string, unknown>>("public/get-insurance", { instrument_name: name });
    },
  };
}
