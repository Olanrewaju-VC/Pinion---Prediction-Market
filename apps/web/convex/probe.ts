import { internalAction } from "./_generated/server";

const B = "https://api.crypto.com/fcm/v1/public/";
const j = async (m: string, q: Record<string, string> = {}) => {
  const r = await fetch(B + m + "?" + new URLSearchParams(q));
  return (await r.json()) as { code?: number; message?: string; result?: any };
};
const brief = (r: { code?: number; message?: string; result?: any }) => ({
  code: r.code,
  msg: r.message,
  rows: Array.isArray(r.result?.data) ? r.result.data.length : undefined,
  fields: r.result?.data?.[0] ? Object.keys(r.result.data[0]).slice(0, 14) : r.result ? Object.keys(r.result).slice(0, 8) : [],
});

/** Developer check: exercises every public endpoint with read-only GETs. Not callable from a browser. */
export const publicEndpoints = internalAction({
  args: {},
  handler: async () => {
    const out: Record<string, unknown> = {};
    const events = (await j("get-events", { limit: "50" })).result.data as Array<{ symbol: string }>;
    out["get-events"] = { rows: events.length };
    let sample = "";
    let traded = "";
    for (const e of events.slice(0, 25)) {
      const ins = (await j("get-instruments", { event_symbols: e.symbol, limit: "6" })).result.data as Array<{ symbol: string }>;
      sample ||= ins[0]?.symbol ?? "";
      for (const i of ins) {
        const t = (await j("get-trades", { instrument_name: i.symbol, count: "3" })).result?.data ?? [];
        if (t.length) { traded = i.symbol; out["get-trades"] = { ...brief(await j("get-trades", { instrument_name: i.symbol, count: "3" })), sample: t[0] }; break; }
      }
      if (traded) break;
    }
    out["get-instruments"] = brief(await j("get-instruments", { event_symbols: events[0]!.symbol, limit: "2" }));
    out["get-tickers"] = brief(await j("get-tickers", { instrument_name: sample }));
    out["get-book"] = brief(await j("get-book", { instrument_name: sample, depth: "5" }));
    if (traded) out["get-candlestick"] = { ...brief(await j("get-candlestick", { instrument_name: traded, timeframe: "1h", count: "5" })), sample: (await j("get-candlestick", { instrument_name: traded, timeframe: "1h", count: "2" })).result?.data?.[0] };
    else out["get-candlestick"] = brief(await j("get-candlestick", { instrument_name: sample, timeframe: "1h", count: "5" }));
    out["get-valuations"] = brief(await j("get-valuations", { instrument_name: sample, valuation_type: "index_price" }));
    for (const m of ["get-announcements", "get-risk-parameters", "get-insurance", "get-deposit-instruments"]) out[m] = brief(await j(m));

    // Official results: expired instruments with their settlement value (1 = the outcome happened, 0 = it did not)
    let cursor = "";
    let scanned = 0;
    const sports: unknown[] = [];
    const families = new Set<string>();
    let lastT = 0;
    for (let p = 0; p < 60; p++) {
      const r = await j("get-expired-settlement-price", cursor ? { cursor } : {});
      const d = (r.result?.data ?? []) as Array<{ i: string; x: number; v: string; t: number }>;
      scanned += d.length;
      for (const x of d) {
        const fam = x.i.split(".")[3] ?? "";
        families.add(fam.split("-")[0]!);
        lastT = Math.max(lastT, x.t);
        if (/TENNIS|TTEN|NBA|CFB|NFL|FIFA|NHL|MLB|EPL|SOCCER/i.test(x.i) && sports.length < 5) sports.push(x);
      }
      cursor = r.result?.next_cursor ?? "";
      if (!cursor || d.length < 100) break;
    }
    out["get-expired-settlement-price"] = { scanned, latestSettled: lastT ? new Date(lastT).toISOString() : null, families: [...families].slice(0, 30), sportsRows: sports };
    return out;
  },
});

/** How can we fetch the official result for one instrument? Tries the likely parameters. */
export const settlementLookup = internalAction({
  args: {},
  handler: async () => {
    const out: Record<string, unknown> = {};
    const sample = "NX.F.OPT.TENNIS-0050-260916-M.O.1.1.20261231";
    const since = String(Date.now() - 3 * 86400_000);
    const tries: Array<[string, Record<string, string>]> = [
      ["instrument_name", { instrument_name: sample }],
      ["instrument_names", { instrument_names: sample }],
      ["underlying_symbol", { underlying_symbol: "TENNIS-0050-260916-M" }],
      ["event_symbol", { event_symbol: "TENNIS-0050-260916-M" }],
      ["since(ms) 3d", { since }],
      ["start_ts", { start_ts: since }],
      ["limit=5", { limit: "5" }],
    ];
    for (const [name, q] of tries) {
      const r = await j("get-expired-settlement-price", q);
      const d = (r.result?.data ?? []) as Array<{ i: string; v: string; t: number }>;
      out[name] = { code: r.code, msg: r.message, rows: d.length, first: d[0] ? { i: d[0].i, v: d[0].v, t: new Date(d[0].t).toISOString() } : null, last: d.at(-1) ? { i: d.at(-1)!.i, t: new Date(d.at(-1)!.t).toISOString() } : null };
    }
    return out;
  },
});

/** Finds instruments that have candles or trades, so we know the real shape. */
export const chartShapes = internalAction({
  args: {},
  handler: async () => {
    const out: Record<string, unknown> = {};
    const events = (await j("get-events", { limit: "100" })).result.data as Array<{ symbol: string }>;
    let withCandles = 0, withTrades = 0, checked = 0;
    for (const e of events.slice(0, 60)) {
      const ins = (await j("get-instruments", { event_symbols: e.symbol, limit: "4" })).result.data as Array<{ symbol: string }>;
      for (const i of ins.slice(0, 2)) {
        checked++;
        for (const tf of ["1m", "1h", "1D"]) {
          const c = await j("get-candlestick", { instrument_name: i.symbol, timeframe: tf, count: "5" });
          if (c.result?.data?.length) { withCandles++; out.candle ??= { instrument: i.symbol, tf, interval: c.result.interval, sample: c.result.data.slice(0, 2), code: c.code }; break; }
          out.candleEmpty ??= { tf, code: c.code, msg: c.message, result: c.result };
        }
        const t = await j("get-trades", { instrument_name: i.symbol, count: "3" });
        if (t.result?.data?.length) { withTrades++; out.trade ??= t.result.data[0]; }
      }
      if (out.candle && out.trade) break;
    }
    out.counts = { checked, withCandles, withTrades };
    const bad = await j("get-candlestick", { instrument_name: "NX.F.OPT.TENNIS-0050-260916-M.O.1.1.20261231", timeframe: "1h", count: "5" });
    out.settledCandle = { code: bad.code, msg: bad.message, rows: bad.result?.data?.length };
    return out;
  },
});
