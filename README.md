## Stock Analytics App

This is a **Next.js stock analytics MVP** built with the App Router, TypeScript, and Tailwind CSS.  
It provides:

- **Dashboard** with a watchlist, live quotes, and a simple price chart
- **Screener** with basic filters and “add to watchlist”
- **Backtesting** for buy‑and‑hold and SMA crossover strategies

---

## Prerequisites

- **Node.js** 18+ (recommended: 20+)
- A free **Alpha Vantage** API key (`https://www.alphavantage.co`)

---

## Setup

1. **Install dependencies**

   ```bash
   cd stock-analytics-app
   npm install
   ```

2. **Configure environment variables**

   Create a `.env.local` file at the project root (you can copy from `.env.local.example`):

   ```bash
   cp .env.local.example .env.local
   ```

   Then edit `.env.local` and set your Alpha Vantage API key:

   ```bash
   STOCK_API_KEY=your_alpha_vantage_key_here
   STOCK_API_BASE_URL=https://www.alphavantage.co
   ```

   These are used by the server-side helpers in `src/lib/stockApi.ts` and the API routes under `src/app/api/`.

---

## Running the app locally

Start the development server:

```bash
npm run dev
```

Then open `http://localhost:3000` in your browser.

Routes:

- `/` or `/dashboard` – main dashboard with:
  - **Watchlist** (symbols persisted in `localStorage`)
  - Quote panel (via `/api/stocks/quote`)
  - 1‑month daily **price chart** (via `/api/stocks/history`)
- `/screener` – basic stock screener:
  - Filters for price, volume, and rough size bucket
  - Results fetched via `/api/stocks/screener`
  - Each row has an **“Add to watchlist”** action (writes to `localStorage`)
- `/backtest` – backtesting UI:
  - Choose symbol and strategy (buy & hold or SMA crossover)
  - Runs on up to 1 year of daily data via `/api/backtest`
  - Shows total return, max drawdown, trades list, and an equity curve chart

---

## Notes

- This is an **MVP** for personal use and experimentation; no authentication is implemented.
- All user-specific preferences (watchlist) are stored in the **browser’s `localStorage`**.
- The app calls Alpha Vantage through **Next.js route handlers** for basic security and caching.

