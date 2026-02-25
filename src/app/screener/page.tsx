"use client";

import { useEffect, useState } from "react";
import type { ScreenerResult } from "@/lib/stockApi";

type Filters = {
  minPrice?: number;
  maxPrice?: number;
  minVolume?: number;
  marketCapCategory?: "small" | "mid" | "large" | "";
};

export default function ScreenerPage() {
  const [filters, setFilters] = useState<Filters>({
    minPrice: 5,
    maxPrice: 500,
    minVolume: 50000,
    marketCapCategory: "",
  });
  const [results, setResults] = useState<ScreenerResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    runScreener();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function runScreener() {
    setIsLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (filters.minPrice != null)
      params.append("minPrice", String(filters.minPrice));
    if (filters.maxPrice != null)
      params.append("maxPrice", String(filters.maxPrice));
    if (filters.minVolume != null)
      params.append("minVolume", String(filters.minVolume));
    if (filters.marketCapCategory)
      params.append("marketCapCategory", filters.marketCapCategory);

    fetch(`/api/stocks/screener?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Failed to run screener");
        }
        const data = (await res.json()) as { results: ScreenerResult[] };
        setResults(data.results);
      })
      .catch((err) => {
        setError(err.message ?? "Error running screener");
      })
      .finally(() => setIsLoading(false));
  }

  function addToWatchlist(symbol: string) {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("watchlist");
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return;
      if (!list.includes(symbol)) {
        const updated = [...list, symbol];
        window.localStorage.setItem("watchlist", JSON.stringify(updated));
      }
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Screener
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Filter for stocks by price, volume, and basic size buckets.
          </p>
        </div>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white/80 p-4 shadow-sm">
        <form
          className="grid gap-4 md:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            runScreener();
          }}
        >
          <div className="space-y-1 text-sm">
            <label className="block text-xs font-medium text-zinc-600">
              Min price
            </label>
            <input
              type="number"
              value={filters.minPrice ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  minPrice: e.target.value ? Number(e.target.value) : undefined,
                }))
              }
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-900"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-xs font-medium text-zinc-600">
              Max price
            </label>
            <input
              type="number"
              value={filters.maxPrice ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  maxPrice: e.target.value ? Number(e.target.value) : undefined,
                }))
              }
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-900"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-xs font-medium text-zinc-600">
              Min volume
            </label>
            <input
              type="number"
              value={filters.minVolume ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  minVolume: e.target.value
                    ? Number(e.target.value)
                    : undefined,
                }))
              }
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-900"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-xs font-medium text-zinc-600">
              Market cap
            </label>
            <select
              value={filters.marketCapCategory ?? ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  marketCapCategory: e.target.value as Filters["marketCapCategory"],
                }))
              }
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-900"
            >
              <option value="">Any</option>
              <option value="small">Small</option>
              <option value="mid">Mid</option>
              <option value="large">Large</option>
            </select>
          </div>
          <div className="flex items-end justify-end md:col-span-4">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-zinc-800 disabled:opacity-60"
            >
              {isLoading ? "Running…" : "Run screener"}
            </button>
          </div>
        </form>
        {error && (
          <p className="mt-2 text-xs text-red-600">
            {error}
          </p>
        )}
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white/80 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-800">
            Results
          </h2>
          <span className="text-xs text-zinc-500">
            {results.length} matches
          </span>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-2 py-1.5">Symbol</th>
                <th className="px-2 py-1.5">Name</th>
                <th className="px-2 py-1.5">Price</th>
                <th className="px-2 py-1.5">Volume</th>
                <th className="px-2 py-1.5">Market cap</th>
                <th className="px-2 py-1.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {results.length === 0 && !isLoading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-2 py-4 text-center text-sm text-zinc-500"
                  >
                    No results yet. Adjust filters and run the screener.
                  </td>
                </tr>
              )}
              {results.map((row) => (
                <tr
                  key={row.symbol}
                  className="border-t border-zinc-100 hover:bg-zinc-50"
                >
                  <td className="px-2 py-1.5 font-medium text-zinc-900">
                    {row.symbol}
                  </td>
                  <td className="px-2 py-1.5 text-zinc-700">
                    {row.name}
                  </td>
                  <td className="px-2 py-1.5 text-zinc-700">
                    {Number.isFinite(row.price)
                      ? `$${row.price.toFixed(2)}`
                      : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-zinc-700">
                    {row.volume != null ? row.volume.toLocaleString() : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-zinc-700">
                    {row.marketCap != null
                      ? `$${(row.marketCap / 1_000_000_000).toFixed(1)}B`
                      : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => addToWatchlist(row.symbol)}
                      className="rounded-md border border-zinc-300 px-2 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
                    >
                      Add to watchlist
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

