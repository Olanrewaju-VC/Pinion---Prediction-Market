import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation } from "./_generated/server";

const FOREVER = 8_640_000_000_000_000;
const DAY = 86_400_000;

async function currentUser(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not signed in");
  const user = await ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject)).unique();
  if (!user) throw new Error("Profile not created yet");
  return user;
}

/** Throws if the customer's own limits stop this order. Called inside the order transaction. */
export async function assertMayTrade(ctx: QueryCtx, user: Doc<"users">, costKobo: number, now = Date.now()) {
  if (user.excludedUntil && user.excludedUntil > now) throw new Error("Trading is locked by your self-exclusion");
  if (user.cooloffUntil && user.cooloffUntil > now) throw new Error("You are in a cool-off period");
  if (user.weeklyLossLimitKobo) {
    const orders = await ctx.db.query("orders").withIndex("by_user", (q) => q.eq("userId", user._id).gte("createdAt", now - 7 * DAY)).collect();
    const loss = orders.reduce((s, o) => s + o.stakeKobo + o.feeKobo - (o.status === "won" ? o.maxPayoutKobo : o.status === "sold" ? (o.soldKobo ?? 0) : 0), 0);
    if (loss + costKobo > user.weeklyLossLimitKobo) throw new Error("This would pass your weekly loss limit");
  }
}

export async function assertMayDeposit(ctx: QueryCtx, user: Doc<"users">, amountKobo: number, now = Date.now()) {
  if (!user.dailyDepositLimitKobo) return;
  const entries = await ctx.db.query("ledgerEntries").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(200);
  const today = entries.filter((e) => e.kind === "deposit" && e.createdAt > now - DAY).reduce((s, e) => s + e.amountKobo, 0);
  if (today + amountKobo > user.dailyDepositLimitKobo) throw new Error("This would pass your daily deposit limit");
}

/** Limits can be tightened at once. Loosening or removing one is allowed only when the new value is higher than the old one. */
export const setLimits = mutation({
  args: { dailyDepositNgn: v.optional(v.number()), weeklyLossNgn: v.optional(v.number()) },
  handler: async (ctx, a) => {
    const user = await currentUser(ctx);
    const patch: Partial<Doc<"users">> = {};
    if (a.dailyDepositNgn !== undefined) patch.dailyDepositLimitKobo = a.dailyDepositNgn > 0 ? Math.round(a.dailyDepositNgn * 100) : undefined;
    if (a.weeklyLossNgn !== undefined) patch.weeklyLossLimitKobo = a.weeklyLossNgn > 0 ? Math.round(a.weeklyLossNgn * 100) : undefined;
    await ctx.db.patch(user._id, patch);
  },
});

export const coolOff = mutation({
  args: { days: v.union(v.literal(1), v.literal(7), v.literal(30)) },
  handler: async (ctx, { days }) => {
    const user = await currentUser(ctx);
    const until = Date.now() + days * DAY;
    await ctx.db.patch(user._id, { cooloffUntil: Math.max(until, user.cooloffUntil ?? 0) }); // can only be extended
  },
});

export const selfExclude = mutation({
  args: { months: v.union(v.literal(6), v.literal("forever")) },
  handler: async (ctx, { months }) => {
    const user = await currentUser(ctx);
    const until = months === "forever" ? FOREVER : Date.now() + 183 * DAY;
    await ctx.db.patch(user._id, { excludedUntil: Math.max(until, user.excludedUntil ?? 0) }); // can only be extended
  },
});
