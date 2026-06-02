import { query } from "../../_generated/server";
import { v } from "convex/values";
import { Doc } from "../../_generated/dataModel";

export const getUser = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    return await ctx.db.get(userId);
  },
});

export const getUserByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
  },
});

export const getUsersByIds = query({
  args: { userIds: v.array(v.id("users")) },
  handler: async (ctx, { userIds }) => {
    const users = await Promise.all(userIds.map((id) => ctx.db.get(id)));
    return users.filter(Boolean);
  },
});

export const listRepsByVendor = query({
  args: { vendorId: v.id("vendors") },
  handler: async (ctx, { vendorId }): Promise<Doc<"users">[]> => {
    const all = await ctx.db.query("users").collect();
    return all.filter((u) => u.vendorId === vendorId);
  },
});

export const listAllUsers = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("users"),
      name: v.string(),
      email: v.string(),
      avatarUrl: v.optional(v.string()),
      username: v.optional(v.string()),
      userRole: v.optional(v.union(v.literal("vendor"), v.literal("buyer"))),
    }),
  ),
  handler: async (ctx) => {
    const users = await ctx.db.query("users").order("asc").collect();
    return users.map(({ _id, name, email, avatarUrl, username, userRole }) => ({
      _id,
      name,
      email,
      avatarUrl,
      username,
      userRole,
    }));
  },
});
