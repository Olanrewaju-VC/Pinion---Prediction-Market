import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const MAX = 500;

export const list = query({
  args: { eventSymbol: v.string() },
  handler: async (ctx, { eventSymbol }) => {
    const identity = await ctx.auth.getUserIdentity();
    const me = identity ? await ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject)).unique() : null;
    const rows = await ctx.db.query("comments").withIndex("by_event", (q) => q.eq("eventSymbol", eventSymbol)).order("desc").take(300);
    return rows.map((c) => ({ _id: c._id, parentId: c.parentId ?? null, author: c.authorName, body: c.body, createdAt: c.createdAt, mine: !!me && c.userId === me._id }));
  },
});

export const post = mutation({
  args: { eventSymbol: v.string(), body: v.string(), parentId: v.optional(v.id("comments")) },
  handler: async (ctx, a) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Sign in to comment");
    const user = await ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject)).unique();
    if (!user) throw new Error("Profile not created yet");
    const body = a.body.trim();
    if (body.length === 0 || body.length > MAX) throw new Error(`Write between 1 and ${MAX} characters`);

    const recent = await ctx.db.query("comments").withIndex("by_user", (q) => q.eq("userId", user._id).gte("createdAt", Date.now() - 60_000)).collect();
    if (recent.length >= 5) throw new Error("Slow down. Try again in a minute");

    let parentId = a.parentId;
    if (parentId) {
      const parent = await ctx.db.get(parentId);
      if (!parent || parent.eventSymbol !== a.eventSymbol) throw new Error("That comment is gone");
      parentId = parent.parentId ?? parent._id; // replies stay one level deep
    }
    // Public name: first name, else "Trader-" plus 4 characters of the id. Never any part of the email.
    const authorName = (identity.givenName ?? identity.name?.split(" ")[0] ?? `Trader-${user._id.slice(-4)}`).slice(0, 24);
    await ctx.db.insert("comments", { eventSymbol: a.eventSymbol, userId: user._id, authorName, body, parentId, createdAt: Date.now() });
  },
});

export const remove = mutation({
  args: { commentId: v.id("comments") },
  handler: async (ctx, { commentId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not signed in");
    const user = await ctx.db.query("users").withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject)).unique();
    const c = await ctx.db.get(commentId);
    if (!user || !c || c.userId !== user._id) throw new Error("Not yours to delete");
    const replies = await ctx.db.query("comments").withIndex("by_event", (q) => q.eq("eventSymbol", c.eventSymbol)).collect();
    for (const r of replies.filter((x) => x.parentId === commentId)) await ctx.db.delete(r._id);
    await ctx.db.delete(commentId);
  },
});
