# there° coffee roasters

A view-only digital menu for **there° coffee roasters**, powered by Convex and React. All menu content comes from the database — the frontend never hardcodes items.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start Convex (first run will prompt you to log in and create a project):

```bash
npx convex dev
```

This creates `.env.local` with your `VITE_CONVEX_URL`.

3. In another terminal, start the frontend (or use the combined command):

```bash
npm run dev
```

4. Open the backoffice at [http://localhost:5173/admin](http://localhost:5173/admin) and click **seed menu data** to load the menu from your physical menu card.

## Pages

| Route | Purpose |
|-------|---------|
| `/` | Public menu (view only) |
| `/admin` | Backoffice — edit items, prices, categories, shop info |

## Stack

- React + TypeScript + Vite
- Convex (real-time database)
- React Router
