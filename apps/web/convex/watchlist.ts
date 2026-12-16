import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";

const MAX_WATCHED = 100;
const EVENT = /^[A-Z0-9][A-Z0-9.\-]{2,60}$/;

async function me(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject)).unique();
}

/** Event symbols the signed-in user is watching, newest first. Empty when signed out. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await me(ctx);
    if (!user) return [];
    const rows = await ctx.db.query("watchlist").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(MAX_WATCHED);
    return rows.map((r) => r.eventSymbol);
  },
});

/** Adds the event if it is not watched, removes it if it is. Returns the new state. */
export const toggle = mutation({
  args: { eventSymbol: v.string() },
  handler: async (ctx, { eventSymbol }) => {
    const user = await me(ctx);
    if (!user) throw new Error("Sign in to watch events");
    if (!EVENT.test(eventSymbol)) throw new Error("Unknown event");
    const existing = await ctx.db.query("watchlist").withIndex("by_user_event", (q) => q.eq("userId", user._id).eq("eventSymbol", eventSymbol)).unique();
    if (existing) {
      await ctx.db.delete(existing._id);
      return false;
    }
    const count = (await ctx.db.query("watchlist").withIndex("by_user", (q) => q.eq("userId", user._id)).take(MAX_WATCHED + 1)).length;
    if (count >= MAX_WATCHED) throw new Error("You can watch up to 100 events. Remove one first");
    await ctx.db.insert("watchlist", { userId: user._id, eventSymbol, createdAt: Date.now() });
    return true;
  },
});
