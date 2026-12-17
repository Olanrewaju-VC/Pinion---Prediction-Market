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
    /** Responsible-trading controls the customer sets themselves */
    dailyDepositLimitKobo: v.optional(v.number()),
    weeklyLossLimitKobo: v.optional(v.number()),
    cooloffUntil: v.optional(v.number()),
    excludedUntil: v.optional(v.number()),
  }).index("by_clerkId", ["clerkId"]),

  wallets: defineTable({
    userId: v.id("users"),
    /** Spendable + held, in kobo */
    balanceKobo: v.number(),
    /** Part of the balance reserved for open orders, in kobo */
    heldKobo: v.number(),
  }).index("by_user", ["userId"]),

  /** Simulated fills while TEST_MODE is on. Real fills will come from the exchange gateway. */
  orders: defineTable({
    userId: v.id("users"),
    clientOid: v.string(),
    eventSymbol: v.string(),
    eventName: v.string(),
    /** The instrument actually bought. For NO on a two-way market this is the OTHER outcome. */
    instrument: v.string(),
    label: v.string(),
    side: v.union(v.literal("yes"), v.literal("no")),
    /** Decimal strings, so no rounding is hidden */
    contracts: v.string(),
    priceUsd: v.string(),
    ngnPerUsd: v.string(),
    stakeKobo: v.number(),
    feeKobo: v.number(),
    maxPayoutKobo: v.number(),
    status: v.union(v.literal("filled"), v.literal("won"), v.literal("lost"), v.literal("sold")),
    settledAt: v.optional(v.number()),
    /** Test mode: when the simulated result arrives */
    settleAt: v.optional(v.number()),
    soldKobo: v.optional(v.number()),
    /** What a settled position actually paid out, in kobo */
    payoutKobo: v.optional(v.number()),
    resultSource: v.optional(v.union(v.literal("official"), v.literal("simulated"))),
    createdAt: v.number(),
  })
    .index("by_clientOid", ["clientOid"])
    .index("by_user", ["userId", "createdAt"])
    .index("by_status", ["status"]),

  /** Instruments someone is looking at or holds. A background job samples their prices for the chart. */
  watched: defineTable({ instrument: v.string(), lastSeen: v.number() }).index("by_instrument", ["instrument"]).index("by_lastSeen", ["lastSeen"]),

  priceSnapshots: defineTable({ instrument: v.string(), t: v.number(), ask: v.optional(v.number()), bid: v.optional(v.number()) }).index("by_instrument", ["instrument", "t"]).index("by_t", ["t"]),

  watchlist: defineTable({
    userId: v.id("users"),
    eventSymbol: v.string(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId", "createdAt"])
    .index("by_user_event", ["userId", "eventSymbol"]),

  comments: defineTable({
    eventSymbol: v.string(),
    userId: v.id("users"),
    authorName: v.string(),
    body: v.string(),
    parentId: v.optional(v.id("comments")),
    createdAt: v.number(),
  })
    .index("by_event", ["eventSymbol", "createdAt"])
    .index("by_user", ["userId", "createdAt"]),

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
