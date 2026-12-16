import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

/** Customer-facing balance. Read-only: there is deliberately NO public mutation that moves money. */
export const myWallet = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;
    const wallet = await ctx.db
      .query("wallets")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (!wallet) return null;
    return {
      balanceKobo: wallet.balanceKobo,
      heldKobo: wallet.heldKobo,
      availableKobo: wallet.balanceKobo - wallet.heldKobo,
    };
  },
});

export const myEntries = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return [];
    return await ctx.db
      .query("ledgerEntries")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(50);
  },
});

/**
 * The only way money moves. Internal, so it can only be called from other server functions
 * (for example the Paystack webhook handler), never from a browser.
 * Idempotent: posting the same `ref` twice changes nothing the second time.
 */
export const post = internalMutation({
  args: {
    userId: v.id("users"),
    kind: v.union(
      v.literal("deposit"),
      v.literal("withdrawal"),
      v.literal("order_hold"),
      v.literal("order_release"),
      v.literal("order_fill"),
      v.literal("fee"),
      v.literal("settlement"),
      v.literal("adjustment"),
    ),
    amountKobo: v.number(),
    ref: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!Number.isSafeInteger(args.amountKobo) || args.amountKobo === 0) {
      throw new Error("amountKobo must be a non-zero whole number of kobo");
    }
    const dup = await ctx.db.query("ledgerEntries").withIndex("by_ref", (q) => q.eq("ref", args.ref)).unique();
    if (dup) return { applied: false as const, entryId: dup._id };

    const wallet = await ctx.db.query("wallets").withIndex("by_user", (q) => q.eq("userId", args.userId)).unique();
    if (!wallet) throw new Error("Wallet not found");

    // Holds move money into "held" without changing the total; everything else changes the total.
    let balance = wallet.balanceKobo;
    let held = wallet.heldKobo;
    if (args.kind === "order_hold") held += args.amountKobo;
    else if (args.kind === "order_release") held -= args.amountKobo;
    else balance += args.amountKobo;

    if (held < 0 || balance < 0 || held > balance) throw new Error("Insufficient funds");

    await ctx.db.patch(wallet._id, { balanceKobo: balance, heldKobo: held });
    const entryId = await ctx.db.insert("ledgerEntries", {
      userId: args.userId,
      kind: args.kind,
      amountKobo: args.amountKobo,
      ref: args.ref,
      note: args.note,
      createdAt: Date.now(),
    });
    return { applied: true as const, entryId };
  },
});
