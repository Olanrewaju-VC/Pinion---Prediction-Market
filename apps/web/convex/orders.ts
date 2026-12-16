import { fxRate, quoteBySpend } from "@pinion/money";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, query } from "./_generated/server";
import { isTestMode } from "./testMode";

const toKobo = (ngn: string) => Math.round(Number(ngn) * 100);

/**
 * Places an order against LIVE public prices but fills it in our own database (no real exchange order).
 * The price is read here, on the server. The browser never tells us what price to use.
 */
export const place = action({
  args: {
    clientOid: v.string(),
    eventSymbol: v.string(),
    eventName: v.string(),
    instrument: v.string(),
    label: v.string(),
    side: v.union(v.literal("yes"), v.literal("no")),
    spendNgn: v.number(),
  },
  handler: async (ctx, args): Promise<{ ok: true; orderId: string; contracts: string; totalNgn: string } | { ok: false; error: string }> => {
    if (!isTestMode()) return { ok: false, error: "Order placing is switched off" };
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { ok: false, error: "Sign in first" };
    if (args.clientOid.length === 0 || args.clientOid.length > 36) return { ok: false, error: "Bad order reference" };

    const res = await fetch(
      `https://api.crypto.com/fcm/v1/public/get-tickers?instrument_names=${encodeURIComponent(args.instrument)}`,
    );
    const json = (await res.json()) as { code: number; result?: { data: Array<{ k: string | null }> } };
    const ask = json.result?.data?.[0]?.k;
    if (!ask || Number(ask) <= 0) return { ok: false, error: "No one is selling this outcome right now" };

    const rate = fxRate(process.env.FX_USD_NGN ?? "1500");
    const q = quoteBySpend({
      priceUsd: ask,
      spendNgn: String(args.spendNgn),
      rate,
      feeUsdPerContract: process.env.FEE_USD_PER_CONTRACT ?? "0.02",
      minOrderNgn: process.env.MIN_ORDER_NGN ?? "100",
    });
    if (!q.ok) return { ok: false, error: q.errors[0]?.message ?? "Invalid order" };

    try {
      const orderId: string = await ctx.runMutation(internal.orders.record, {
        clerkId: identity.subject,
        clientOid: args.clientOid,
        eventSymbol: args.eventSymbol,
        eventName: args.eventName,
        instrument: args.instrument,
        label: args.label,
        side: args.side,
        contracts: q.contracts,
        priceUsd: ask,
        ngnPerUsd: rate.ngnPerUsd.toString(),
        stakeKobo: toKobo(q.stakeNgn),
        feeKobo: toKobo(q.feeNgn),
        maxPayoutKobo: toKobo(q.maxPayoutNgn),
      });
      return { ok: true, orderId, contracts: q.contracts, totalNgn: q.totalNgn };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message.split("\n")[0]!.replace(/^.*Error: /, "") : "Order failed" };
    }
  },
});

/** Idempotent on clientOid: tapping twice cannot buy twice. Money and order change in one transaction. */
export const record = internalMutation({
  args: {
    clerkId: v.string(),
    clientOid: v.string(),
    eventSymbol: v.string(),
    eventName: v.string(),
    instrument: v.string(),
    label: v.string(),
    side: v.union(v.literal("yes"), v.literal("no")),
    contracts: v.string(),
    priceUsd: v.string(),
    ngnPerUsd: v.string(),
    stakeKobo: v.number(),
    feeKobo: v.number(),
    maxPayoutKobo: v.number(),
  },
  handler: async (ctx, a) => {
    const user = await ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", a.clerkId)).unique();
    if (!user) throw new Error("Profile not created yet");

    const dup = await ctx.db.query("orders").withIndex("by_clientOid", (q) => q.eq("clientOid", a.clientOid)).unique();
    if (dup) return dup._id;

    await ctx.runMutation(internal.ledger.post, {
      userId: user._id,
      kind: "order_fill",
      amountKobo: -a.stakeKobo,
      ref: `${a.clientOid}:stake`,
      note: `${a.side.toUpperCase()} ${a.label}`,
    });
    if (a.feeKobo > 0) {
      await ctx.runMutation(internal.ledger.post, {
        userId: user._id,
        kind: "fee",
        amountKobo: -a.feeKobo,
        ref: `${a.clientOid}:fee`,
        note: "Order fee",
      });
    }
    const { clerkId: _c, ...rest } = a;
    return await ctx.db.insert("orders", { ...rest, userId: user._id, status: "filled", createdAt: Date.now() });
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const user = await ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject)).unique();
    if (!user) return [];
    return await ctx.db.query("orders").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(100);
  },
});
