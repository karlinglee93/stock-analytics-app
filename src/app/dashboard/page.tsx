"use client";

import { useEffect, useMemo, useState } from "react";
import type { HistoricalBar, Quote } from "@/lib/stockApi";

type Watchlist = string[];

type PricePoint = {
  date: string;
  close: number;
};

function loadWatchlist(): Watchlist {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("watchlist");
    if (!raw) return ["AAPL", "MSFT", "GOOGL"];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((s) => typeof s === "string").slice(0, 50);
    }
    return ["AAPL", "MSFT", "GOOGL"];
  } catch {
    return ["AAPL", "MSFT", "GOOGL"];
  }
}

function saveWatchlist(list: Watchlist) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("watchlist", JSON.stringify(list));
}

export default function DashboardPage() {
  const [watchlist, setWatchlist] = useState<Watchlist>([]);
  const [inputSymbol, setInputSymbol] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<Record<string, Quote | null>>({});
  const [chartData, setChartData] = useState<PricePoint[]>([]);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initial = loadWatchlist();
    setWatchlist(initial);
    if (initial.length > 0) {
      setSelectedSymbol(initial[0]);
    }
  }, []);

  useEffect(() => {
    if (watchlist.length === 0) return;
    saveWatchlist(watchlist);
  }, [watchlist]);

  useEffect(() => {
    if (!selectedSymbol) return;

    const controller = new AbortController();
    const symbol = selectedSymbol;
    setIsLoadingQuote(true);
    setError(null);

    fetch(`/api/stocks/quote?symbol=${encodeURIComponent(symbol)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Failed to load quote");
        }
        const data = (await res.json()) as { quote: Quote };
        setQuotes((prev) => ({ ...prev, [symbol]: data.quote }));
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message ?? "Error loading quote");
      })
      .finally(() => {
        setIsLoadingQuote(false);
      });

    return () => controller.abort();
  }, [selectedSymbol]);

  useEffect(() => {
    if (!selectedSymbol) return;

    const controller = new AbortController();
    const symbol = selectedSymbol;
    setIsLoadingChart(true);

    const historyParams = new URLSearchParams({
      symbol,
      range: "1M",
    });

    fetch(`/api/stocks/history?${historyParams.toString()}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Failed to load history");
        }
        const data = (await res.json()) as { prices: HistoricalBar[] };
        const points: PricePoint[] = data.prices.map((bar) => ({
          date: bar.date,
          close: bar.close,
        }));
        setChartData(points);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message ?? "Error loading history");
      })
      .finally(() => {
        setIsLoadingChart(false);
      });

    return () => controller.abort();
  }, [selectedSymbol]);

  const selectedQuote: Quote | null = useMemo(() => {
    if (!selectedSymbol) return null;
    return quotes[selectedSymbol] ?? null;
  }, [quotes, selectedSymbol]);

  function handleAddSymbol(e: React.FormEvent) {
    e.preventDefault();
    const symbol = inputSymbol.trim().toUpperCase();
    if (!symbol) return;
    if (watchlist.includes(symbol)) {
      setSelectedSymbol(symbol);
      setInputSymbol("");
      return;
    }
    const updated = [...watchlist, symbol];
    setWatchlist(updated);
    setSelectedSymbol(symbol);
    setInputSymbol("");
  }

  function handleRemoveSymbol(symbol: string) {
    const updated = watchlist.filter((s) => s !== symbol);
    setWatchlist(updated);
    if (selectedSymbol === symbol) {
      setSelectedSymbol(updated[0] ?? null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Manage your watchlist, view quotes, and inspect recent price
            action.
          </p>
        </div>
        <form
          onSubmit={handleAddSymbol}
          className="flex gap-2 text-sm md:w-80"
        >
          <input
            type="text"
            value={inputSymbol}
            onChange={(e) => setInputSymbol(e.target.value)}
            placeholder="Add symbol (e.g. AAPL)"
            className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm outline-none ring-0 placeholder:text-zinc-400 focus:border-zinc-900"
          />
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-zinc-800 disabled:opacity-60"
          >
            Add
          </button>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
        <section className="rounded-lg border border-zinc-200 bg-white/70 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-800">
              Watchlist
            </h2>
            <span className="text-xs text-zinc-500">
              {watchlist.length} symbols
            </span>
          </div>
          <div className="mt-3 space-y-1">
            {watchlist.length === 0 && (
              <p className="text-sm text-zinc-500">
                No symbols yet. Add a ticker to get started.
              </p>
            )}
            {watchlist.map((symbol) => {
              const quote = quotes[symbol];
              const isSelected = symbol === selectedSymbol;
              const change =
                typeof quote?.changePercent === "number"
                  ? quote.changePercent
                  : null;

              return (
                <button
                  key={symbol}
                  type="button"
                  onClick={() => setSelectedSymbol(symbol)}
                  className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-zinc-100 ${
                    isSelected ? "bg-zinc-100" : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-900">
                      {symbol}
                    </span>
                    {quote && (
                      <span className="text-xs text-zinc-500">
                        {quote.price.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {change !== null && (
                      <span
                        className={`text-xs font-medium ${
                          change > 0
                            ? "text-emerald-600"
                            : change < 0
                              ? "text-red-600"
                              : "text-zinc-500"
                        }`}
                      >
                        {change > 0 ? "+" : ""}
                        {change.toFixed(2)}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveSymbol(symbol);
                      }}
                      className="rounded px-1 text-xs text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
                    >
                      ×
                    </button>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="min-w-[160px] flex-1 rounded-lg border border-zinc-200 bg-white/70 p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Selected symbol
              </p>
              <p className="mt-1 text-lg font-semibold text-zinc-900">
                {selectedSymbol ?? "None"}
              </p>
              {selectedQuote && (
                <p className="mt-2 text-sm text-zinc-600">
                  Last price:{" "}
                  <span className="font-semibold text-zinc-900">
                    {selectedQuote.price.toFixed(2)}
                  </span>
                </p>
              )}
            </div>
            <div className="min-w-[160px] flex-1 rounded-lg border border-zinc-200 bg-white/70 p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Change
              </p>
              <p className="mt-1 text-lg font-semibold">
                {selectedQuote?.changePercent != null ? (
                  <span
                    className={
                      selectedQuote.changePercent > 0
                        ? "text-emerald-600"
                        : selectedQuote.changePercent < 0
                          ? "text-red-600"
                          : "text-zinc-700"
                    }
                  >
                    {selectedQuote.changePercent > 0 ? "+" : ""}
                    {selectedQuote.changePercent.toFixed(2)}%
                  </span>
                ) : (
                  <span className="text-zinc-500">N/A</span>
                )}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white/80 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-800">
                Price chart (1M daily)
              </h2>
              {isLoadingChart && (
                <span className="text-xs text-zinc-500">Loading…</span>
              )}
            </div>
            {error && (
              <p className="mt-2 text-xs text-red-600">
                {error}
              </p>
            )}
            <div className="mt-3 h-64">
              {chartData.length === 0 ? (
                <p className="mt-6 text-sm text-zinc-500">
                  Select a symbol with available history to see a chart.
                </p>
              ) : (
                <svg
                  viewBox="0 0 400 200"
                  className="h-full w-full text-zinc-900"
                  role="img"
                  aria-label="Price history line chart"
                >
                  <rect
                    x="0"
                    y="0"
                    width="400"
                    height="200"
                    fill="white"
                  />
                  {(() => {
                    const prices = chartData.map((p) => p.close);
                    const min = Math.min(...prices);
                    const max = Math.max(...prices);
                    const range = max - min || 1;
                    const paddingX = 16;
                    const paddingY = 12;
                    const width = 400 - paddingX * 2;
                    const height = 200 - paddingY * 2;

                    const points = chartData.map((p, index) => {
                      const x =
                        paddingX +
                        (index / Math.max(chartData.length - 1, 1)) * width;
                      const y =
                        paddingY +
                        height -
                        ((p.close - min) / range) * height;
                      return { x, y };
                    });

                    const pathD = points
                      .map((p, index) =>
                        index === 0
                          ? `M ${p.x} ${p.y}`
                          : `L ${p.x} ${p.y}`,
                      )
                      .join(" ");

                    return (
                      <>
                        <polyline
                          points={`${paddingX},${paddingY} ${paddingX},${
                            200 - paddingY
                          } ${400 - paddingX},${200 - paddingY}`}
                          fill="none"
                          stroke="#e4e4e7"
                          strokeWidth="1"
                        />
                        <path
                          d={pathD}
                          fill="none"
                          stroke="#0f172a"
                          strokeWidth="2"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                        />
                      </>
                    );
                  })()}
                </svg>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

