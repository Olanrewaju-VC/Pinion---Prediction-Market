import { v } from "convex/values";
import { internal } from "./_generated/api";
import { assertMayDeposit } from "./limits";
import { mutation, query } from "./_generated/server";

/** Test mode is a Convex environment variable, so it can be switched off without a code change. */
export const isTestMode = () => process.env.TEST_MODE === "true";

/** Operators pause all trading with the Convex variable TRADING_PAUSED=true (for example during maintenance). */
export const isPaused = () => process.env.TRADING_PAUSED === "true";

export const status = query({
  args: {},
  handler: async () => ({ enabled: isTestMode(), paused: isPaused(), pausedNote: process.env.TRADING_PAUSED_NOTE ?? null }),
});

/** Adds play money. Only works while TEST_MODE=true. Never enable it on production. */
export const topUp = mutation({
  args: { amountNgn: v.number() },
  handler: async (ctx, { amountNgn }) => {
    if (!isTestMode()) throw new Error("Test funds are switched off");
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not signed in");
    if (!Number.isInteger(amountNgn) || amountNgn < 100 || amountNgn > 1_000_000) {
      throw new Error("Choose between ₦100 and ₦1,000,000");
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("Profile not created yet");
    await assertMayDeposit(ctx, user, amountNgn * 100);
    await ctx.runMutation(internal.ledger.post, {
      userId: user._id,
      kind: "deposit",
      amountKobo: amountNgn * 100,
      ref: `test-topup:${user._id}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
      note: "Test funds",
    });
  },
});
