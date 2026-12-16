import { fxRate, quoteBySpend } from "@pinion/money";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { action, internalMutation, internalQuery, type MutationCtx, query } from "./_generated/server";
import { assertMayTrade } from "./limits";
import { isPaused, isTestMode } from "./testMode";

const settleSeconds = () => Number(process.env.TEST_SETTLE_SECONDS ?? "60");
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
    if (isPaused()) return { ok: false, error: "Trading is paused. Open positions are safe." };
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
      { const m = e instanceof Error ? e.message.split("\n")[0]!.replace(/^.*Error: /, "") : "Order failed"; return { ok: false, error: m.includes("SLOW_DOWN") ? "Too many orders in a short time. Wait 10 seconds and try again." : m }; }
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

    await assertMayTrade(ctx, user, a.stakeKobo + a.feeKobo);

    // Slow down: at most 5 orders in any 10 seconds
    const recent = await ctx.db.query("orders").withIndex("by_user", (q) => q.eq("userId", user._id).gte("createdAt", Date.now() - 10_000)).collect();
    if (recent.length >= 5) throw new Error("SLOW_DOWN");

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
    return await ctx.db.insert("orders", { ...rest, userId: user._id, status: "filled", createdAt: Date.now(), settleAt: Date.now() + settleSeconds() * 1000 });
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


async function settle(ctx: MutationCtx, order: Doc<"orders">, win: boolean) {
  if (order.status !== "filled") return;
  if (win) {
    await ctx.runMutation(internal.ledger.post, {
      userId: order.userId,
      kind: "settlement",
      amountKobo: order.maxPayoutKobo,
      ref: `${order.clientOid}:settle`,
      note: `Won: ${order.label}`,
    });
  }
  await ctx.db.patch(order._id, { status: win ? "won" : "lost", settledAt: Date.now() });
}

/**
 * TEST MODE: every open position gets a simulated result once its timer is up. The chance of winning is the
 * price paid, which is what the market says the chance is. Real settlement will use the exchange's official result.
 */
export const settleDue = internalMutation({
  args: {},
  handler: async (ctx) => {
    if (!isTestMode()) return 0;
    const now = Date.now();
    const open = await ctx.db.query("orders").filter((q) => q.eq(q.field("status"), "filled")).take(200);
    let n = 0;
    for (const o of open) {
      if ((o.settleAt ?? o.createdAt) > now) continue;
      await settle(ctx, o, Math.random() < Number(o.priceUsd));
      n++;
    }
    return n;
  },
});

/** Sells an open position back at the live bid price (test mode). */
export const sell = action({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }): Promise<{ ok: true; proceedsNgn: string } | { ok: false; error: string }> => {
    if (!isTestMode()) return { ok: false, error: "Selling is switched off" };
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { ok: false, error: "Sign in first" };
    const order = await ctx.runQuery(internal.orders.getOwned, { orderId, clerkId: identity.subject });
    if (!order) return { ok: false, error: "Order not found" };
    if (order.status !== "filled") return { ok: false, error: "This position is already settled" };

    const res = await fetch(`https://api.crypto.com/fcm/v1/public/get-tickers?instrument_names=${encodeURIComponent(order.instrument)}`);
    const json = (await res.json()) as { result?: { data: Array<{ b: string | null }> } };
    const bid = json.result?.data?.[0]?.b;
    if (!bid || Number(bid) <= 0) return { ok: false, error: "No one is buying this outcome right now" };

    const rate = fxRate(process.env.FX_USD_NGN ?? "1500");
    const proceedsKobo = Math.floor(Number(order.contracts) * Number(bid) * Number(rate.ngnPerUsd) * 100);
    if (proceedsKobo <= 0) return { ok: false, error: "Too small to sell" };
    await ctx.runMutation(internal.orders.closeAtBid, { orderId, proceedsKobo });
    return { ok: true, proceedsNgn: (proceedsKobo / 100).toFixed(2) };
  },
});

export const getOwned = internalQuery({
  args: { orderId: v.id("orders"), clerkId: v.string() },
  handler: async (ctx, { orderId, clerkId }) => {
    const user = await ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId)).unique();
    const order = await ctx.db.get(orderId);
    return user && order && order.userId === user._id ? order : null;
  },
});

export const closeAtBid = internalMutation({
  args: { orderId: v.id("orders"), proceedsKobo: v.number() },
  handler: async (ctx, { orderId, proceedsKobo }) => {
    const order = await ctx.db.get(orderId);
    if (!order || order.status !== "filled") return;
    await ctx.runMutation(internal.ledger.post, {
      userId: order.userId,
      kind: "settlement",
      amountKobo: proceedsKobo,
      ref: `${order.clientOid}:sold`,
      note: `Sold: ${order.label}`,
    });
    await ctx.db.patch(orderId, { status: "sold", soldKobo: proceedsKobo, settledAt: Date.now() });
  },
});
