import { mutation } from "./_generated/server";

const SEED_DATA = {
  settings: {
    shopName: "there° coffee roasters",
    tagline: "specialty coffee · fresh bites",
    currency: "BD",
    wifiCode: "there coffee",
    openingHours: [
      { days: "sat–wed", open: "7:00 am", close: "11:00 pm" },
      { days: "thu–fri", open: "7:00 am", close: "12:00 am" },
    ],
  },
  categories: [
    { name: "Coffee", column: "left" as const, accentStyle: "black" as const, order: 0 },
    { name: "Milk Coffee", column: "left" as const, accentStyle: "grey" as const, order: 1 },
    { name: "Tea & More", column: "left" as const, accentStyle: "grey" as const, order: 2 },
    { name: "Sweets & Bowls", column: "right" as const, accentStyle: "none" as const, order: 3 },
    { name: "Toast & Sandwiches", column: "right" as const, accentStyle: "grey" as const, order: 4 },
  ],
  items: [
    [
      { name: "espresso", price: 1.5 },
      { name: "americano", price: 1.75 },
      {
        name: "filter",
        price: 2.5,
        description: "origin of the month",
      },
      { name: "latte", price: 2.75 },
    ],
    [
      { name: "cortado", price: 2 },
      { name: "piccolo", price: 2 },
      { name: "flat white", price: 2.25 },
      { name: "fatty", price: 2.25, description: "double shot" },
    ],
    [
      { name: "tea", price: 2 },
      { name: "iced hibiscus", price: 2 },
      { name: "hot chocolate", price: 2.25 },
    ],
    [
      {
        name: "ice cream",
        price: 2.25,
        description: "vanilla bean ice cream with choice of toppings",
      },
      {
        name: "affogato",
        price: 3.25,
        description: "vanilla bean ice cream, espresso",
      },
      {
        name: "matcha affogato",
        price: 3.75,
        description: "vanilla bean ice cream, matcha",
      },
      {
        name: "waffle sundae",
        price: 3,
        description:
          "warm waffle, vanilla ice cream, syrup, butter, cinnamon sugar, berries",
      },
      {
        name: "yogurt parfait",
        price: 3,
        description: "greek yogurt, honey, granola, berries, seasonal fruits",
      },
      {
        name: "acai",
        price: 3.5,
        description: "acai, seasonal fruits, strawberry, blueberry, granola",
      },
      {
        name: "acai & greek yogurt",
        price: 3.75,
        description:
          "acai and greek yogurt, granola, strawberry, blueberry, seasonal fruits",
      },
    ],
    [
      {
        name: "peanut butter & jelly toast",
        price: 2,
        description: "toasted bread, strawberry jam, peanut butter",
      },
      {
        name: "three cheese sandwich",
        price: 2.75,
        description: "toasted bread, gouda, mozzarella, emmental cheese",
      },
      {
        name: "turkey & cheese sandwich",
        price: 2.75,
        description:
          "toasted bread, smoked turkey, emmental cheese, mixed greens",
      },
    ],
  ],
};

export const seedDatabase = mutation({
  args: {},
  handler: async (ctx) => {
    const existingCategories = await ctx.db.query("categories").first();
    if (existingCategories) {
      return { seeded: false, message: "Database already has data" };
    }

    await ctx.db.insert("settings", SEED_DATA.settings);

    for (let i = 0; i < SEED_DATA.categories.length; i++) {
      const categoryId = await ctx.db.insert("categories", {
        ...SEED_DATA.categories[i],
        isVisible: true,
      });

      const items = SEED_DATA.items[i];
      for (let j = 0; j < items.length; j++) {
        await ctx.db.insert("menuItems", {
          categoryId,
          name: items[j].name,
          description: items[j].description,
          price: items[j].price,
          order: j,
          isVisible: true,
        });
      }
    }

    return { seeded: true, message: "Menu seeded successfully" };
  },
});

export const resetAndSeed = mutation({
  args: {},
  handler: async (ctx) => {
    const allItems = await ctx.db.query("menuItems").collect();
    for (const item of allItems) {
      await ctx.db.delete(item._id);
    }

    const allCategories = await ctx.db.query("categories").collect();
    for (const category of allCategories) {
      await ctx.db.delete(category._id);
    }

    const allSettings = await ctx.db.query("settings").collect();
    for (const setting of allSettings) {
      await ctx.db.delete(setting._id);
    }

    await ctx.db.insert("settings", SEED_DATA.settings);

    for (let i = 0; i < SEED_DATA.categories.length; i++) {
      const categoryId = await ctx.db.insert("categories", {
        ...SEED_DATA.categories[i],
        isVisible: true,
      });

      const items = SEED_DATA.items[i];
      for (let j = 0; j < items.length; j++) {
        await ctx.db.insert("menuItems", {
          categoryId,
          name: items[j].name,
          description: items[j].description,
          price: items[j].price,
          order: j,
          isVisible: true,
        });
      }
    }

    return { seeded: true, message: "Database reset and seeded" };
  },
});
