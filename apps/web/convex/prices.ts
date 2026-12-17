import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server";

const DAY = 86_400_000;
const valid = (s: string) => /^NX\.F\.OPT\.[A-Z0-9.\-]+$/.test(s) && s.length < 90;

/** The event page says "someone is looking at these". Only the names are stored; prices always come from the exchange. */
export const watch = mutation({
  args: { instruments: v.array(v.string()) },
  handler: async (ctx, { instruments }) => {
    const now = Date.now();
    for (const instrument of instruments.filter(valid).slice(0, 8)) {
      const row = await ctx.db.query("watched").withIndex("by_instrument", (q) => q.eq("instrument", instrument)).unique();
      if (row) {
        if (now - row.lastSeen > 30_000) await ctx.db.patch(row._id, { lastSeen: now });
      } else {
        const count = (await ctx.db.query("watched").take(301)).length;
        if (count < 300) await ctx.db.insert("watched", { instrument, lastSeen: now });
      }
    }
  },
});

export const history = query({
  args: { instrument: v.string(), sinceMs: v.number() },
  handler: async (ctx, { instrument, sinceMs }) => {
    const rows = await ctx.db
      .query("priceSnapshots")
      .withIndex("by_instrument", (q) => q.eq("instrument", instrument).gte("t", Math.max(sinceMs, Date.now() - 7 * DAY)))
      .order("desc")
      .take(600);
    return rows.reverse().map((r) => ({ t: r.t, ask: r.ask ?? null, bid: r.bid ?? null }));
  },
});

export const listWatched = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rows = await ctx.db.query("watched").take(300);
    return rows.filter((r) => now - r.lastSeen < DAY).map((r) => r.instrument);
  },
});

export const save = internalMutation({
  args: { rows: v.array(v.object({ instrument: v.string(), t: v.number(), ask: v.optional(v.number()), bid: v.optional(v.number()) })) },
  handler: async (ctx, { rows }) => {
    for (const r of rows) await ctx.db.insert("priceSnapshots", r);
    // Tidy up: drop a batch of snapshots older than a week, and watched entries idle for a day
    const old = await ctx.db.query("priceSnapshots").withIndex("by_t", (q) => q.lt("t", Date.now() - 7 * DAY)).take(200);
    for (const o of old) await ctx.db.delete(o._id);
    const idle = await ctx.db.query("watched").withIndex("by_lastSeen", (q) => q.lt("lastSeen", Date.now() - DAY)).take(50);
    for (const w of idle) await ctx.db.delete(w._id);
  },
});

/** Every minute: record the best sell and buy price of everything being watched. */
export const sample = internalAction({
  args: {},
  handler: async (ctx) => {
    const names: string[] = await ctx.runQuery(internal.prices.listWatched, {});
    const rows: Array<{ instrument: string; t: number; ask?: number; bid?: number }> = [];
    const t = Date.now();
    for (let i = 0; i < names.length; i += 50) {
      const batch = names.slice(i, i + 50);
      try {
        const res = await fetch(`https://api.crypto.com/fcm/v1/public/get-tickers?instrument_names=${encodeURIComponent(batch.join(","))}`);
        const json = (await res.json()) as { result?: { data: Array<{ i: string; k: string | null; b: string | null }> } };
        for (const d of json.result?.data ?? []) {
          const ask = d.k ? Number(d.k) : undefined;
          const bid = d.b ? Number(d.b) : undefined;
          if (ask || bid) rows.push({ instrument: d.i, t, ask: ask || undefined, bid: bid || undefined });
        }
      } catch {
        /* skip this round */
      }
    }
    if (rows.length) await ctx.runMutation(internal.prices.save, { rows });
    return rows.length;
  },
});
