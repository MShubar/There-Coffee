import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getMenu = query({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db.query("settings").first();
    const categories = await ctx.db
      .query("categories")
      .withIndex("by_order")
      .collect();

    const visibleCategories = categories.filter((c) => c.isVisible);

    const itemsByCategory = await Promise.all(
      visibleCategories.map(async (category) => {
        const items = await ctx.db
          .query("menuItems")
          .withIndex("by_category_order", (q) =>
            q.eq("categoryId", category._id),
          )
          .collect();
        return {
          category,
          items: items.filter((item) => item.isVisible),
        };
      }),
    );

    return {
      settings,
      sections: itemsByCategory.filter((s) => s.items.length > 0),
    };
  },
});

export const getAdminData = query({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db.query("settings").first();
    const categories = await ctx.db
      .query("categories")
      .withIndex("by_order")
      .collect();

    const sections = await Promise.all(
      categories.map(async (category) => {
        const items = await ctx.db
          .query("menuItems")
          .withIndex("by_category_order", (q) =>
            q.eq("categoryId", category._id),
          )
          .collect();
        return { category, items };
      }),
    );

    return { settings, sections };
  },
});

export const updateSettings = mutation({
  args: {
    shopName: v.string(),
    tagline: v.optional(v.string()),
    currency: v.string(),
    wifiCode: v.optional(v.string()),
    openingHours: v.optional(
      v.array(
        v.object({
          days: v.string(),
          open: v.string(),
          close: v.string(),
        }),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("settings").first();
    if (existing) {
      await ctx.db.patch(existing._id, args);
      return existing._id;
    }
    return await ctx.db.insert("settings", args);
  },
});

export const createCategory = mutation({
  args: {
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const categories = await ctx.db.query("categories").collect();
    const maxOrder = categories.reduce((max, c) => Math.max(max, c.order), -1);

    return await ctx.db.insert("categories", {
      name: args.name,
      column: "left",
      accentStyle: "none",
      order: maxOrder + 1,
      isVisible: true,
    });
  },
});

export const updateCategory = mutation({
  args: {
    id: v.id("categories"),
    name: v.optional(v.string()),
    column: v.optional(v.union(v.literal("left"), v.literal("right"))),
    accentStyle: v.optional(
      v.union(v.literal("black"), v.literal("grey"), v.literal("none")),
    ),
    order: v.optional(v.number()),
    isVisible: v.optional(v.boolean()),
  },
  handler: async (ctx, { id, ...updates }) => {
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([, value]) => value !== undefined),
    );
    await ctx.db.patch(id, filtered);
  },
});

export const deleteCategory = mutation({
  args: { id: v.id("categories") },
  handler: async (ctx, { id }) => {
    const items = await ctx.db
      .query("menuItems")
      .withIndex("by_category", (q) => q.eq("categoryId", id))
      .collect();
    for (const item of items) {
      await ctx.db.delete(item._id);
    }
    await ctx.db.delete(id);
  },
});

export const createMenuItem = mutation({
  args: {
    categoryId: v.id("categories"),
    name: v.string(),
    description: v.optional(v.string()),
    price: v.number(),
  },
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("menuItems")
      .withIndex("by_category", (q) => q.eq("categoryId", args.categoryId))
      .collect();
    const maxOrder = items.reduce((max, i) => Math.max(max, i.order), -1);

    return await ctx.db.insert("menuItems", {
      ...args,
      order: maxOrder + 1,
      isVisible: true,
    });
  },
});

export const updateMenuItem = mutation({
  args: {
    id: v.id("menuItems"),
    categoryId: v.optional(v.id("categories")),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    price: v.optional(v.number()),
    order: v.optional(v.number()),
    isVisible: v.optional(v.boolean()),
  },
  handler: async (ctx, { id, ...updates }) => {
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([, value]) => value !== undefined),
    );
    await ctx.db.patch(id, filtered);
  },
});

export const deleteMenuItem = mutation({
  args: { id: v.id("menuItems") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);
  },
});

export const reorderCategories = mutation({
  args: { orderedIds: v.array(v.id("categories")) },
  handler: async (ctx, { orderedIds }) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await ctx.db.patch(orderedIds[i], { order: i });
    }
  },
});

export const reorderMenuItems = mutation({
  args: {
    categoryId: v.id("categories"),
    orderedIds: v.array(v.id("menuItems")),
  },
  handler: async (ctx, { orderedIds }) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await ctx.db.patch(orderedIds[i], { order: i });
    }
  },
});
