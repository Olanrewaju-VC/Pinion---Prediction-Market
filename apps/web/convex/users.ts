import { mutation, query } from "./_generated/server";

/** Called once after sign-in. Creates the Pinion profile and an empty wallet if they do not exist. */
export const store = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not signed in");

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (existing) return existing._id;

    const userId = await ctx.db.insert("users", {
      clerkId: identity.subject,
      email: identity.email,
      name: identity.name,
      kycTier: 0,
      kycStatus: "none",
      createdAt: Date.now(),
    });
    await ctx.db.insert("wallets", { userId, balanceKobo: 0, heldKobo: 0 });
    return userId;
  },
});

/** Records the 18+ / Nigeria / risk confirmation. Idempotent. */
export const acceptRisk = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not signed in");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("Profile not created yet");
    if (!user.riskAcceptedAt) await ctx.db.patch(user._id, { riskAcceptedAt: Date.now() });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});
