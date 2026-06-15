import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  categories: defineTable({
    name: v.optional(v.string()),
    column: v.union(v.literal("left"), v.literal("right")),
    order: v.number(),
    accentStyle: v.union(
      v.literal("black"),
      v.literal("grey"),
      v.literal("none"),
    ),
    isVisible: v.boolean(),
  }).index("by_order", ["order"]),

  menuItems: defineTable({
    categoryId: v.id("categories"),
    name: v.string(),
    description: v.optional(v.string()),
    price: v.number(),
    order: v.number(),
    isVisible: v.boolean(),
  })
    .index("by_category", ["categoryId"])
    .index("by_category_order", ["categoryId", "order"]),

  settings: defineTable({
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
  }),
});
