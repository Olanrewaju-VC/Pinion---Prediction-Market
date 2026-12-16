import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Money is stored as whole kobo (integer). Never floats. 100 kobo = ₦1.
 * The ledger is append-only. The wallets row is a cached total that is only changed in the same
 * transaction that appends a ledger entry (see ledger.ts).
 */
export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    /** 0 = not verified, 1..3 = Nigerian KYC tiers (PRD 6.1) */
    kycTier: v.number(),
    kycStatus: v.union(v.literal("none"), v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    createdAt: v.number(),
    /** Set when the person confirms they are 18+, live in Nigeria and understand the risk (PRD 6.1) */
    riskAcceptedAt: v.optional(v.number()),
  }).index("by_clerkId", ["clerkId"]),

  wallets: defineTable({
    userId: v.id("users"),
    /** Spendable + held, in kobo */
    balanceKobo: v.number(),
    /** Part of the balance reserved for open orders, in kobo */
    heldKobo: v.number(),
  }).index("by_user", ["userId"]),

  ledgerEntries: defineTable({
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
    /** Signed. Positive adds to the balance, negative removes. */
    amountKobo: v.number(),
    /** Idempotency key (for example a Paystack reference). Unique per entry. */
    ref: v.string(),
    note: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_ref", ["ref"])
    .index("by_user", ["userId", "createdAt"]),
});
