"use client";

import { useState } from "react";
import type { BacktestResult } from "@/lib/backtest";

type Strategy = "buy-and-hold" | "sma-crossover";

export default function BacktestPage() {
  const [symbol, setSymbol] = useState("AAPL");
  const [strategy, setStrategy] = useState<Strategy>("buy-and-hold");
  const [shortWindow, setShortWindow] = useState(20);
  const [longWindow, setLongWindow] = useState(50);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runBacktest(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/backtest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          symbol,
          strategy,
          shortWindow: strategy === "sma-crossover" ? shortWindow : undefined,
          longWindow: strategy === "sma-crossover" ? longWindow : undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message = data?.error ?? "Failed to run backtest";
        throw new Error(message);
      }

      const data = (await res.json()) as { result: BacktestResult };
      setResult(data.result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unexpected error in backtest",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Backtesting
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Evaluate simple strategies on up to 1 year of daily data.
          </p>
        </div>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white/80 p-4 shadow-sm">
        <form
          onSubmit={runBacktest}
          className="grid gap-4 md:grid-cols-4 md:items-end"
        >
          <div className="space-y-1 text-sm">
            <label className="block text-xs font-medium text-zinc-600">
              Symbol
            </label>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-900"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-xs font-medium text-zinc-600">
              Strategy
            </label>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as Strategy)}
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-900"
            >
              <option value="buy-and-hold">Buy &amp; Hold</option>
              <option value="sma-crossover">SMA Crossover</option>
            </select>
          </div>
          {strategy === "sma-crossover" && (
            <>
              <div className="space-y-1 text-sm">
                <label className="block text-xs font-medium text-zinc-600">
                  Short window
                </label>
                <input
                  type="number"
                  value={shortWindow}
                  min={5}
                  max={100}
                  onChange={(e) =>
                    setShortWindow(Number(e.target.value) || 20)
                  }
                  className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-900"
                />
              </div>
              <div className="space-y-1 text-sm">
                <label className="block text-xs font-medium text-zinc-600">
                  Long window
                </label>
                <input
                  type="number"
                  value={longWindow}
                  min={10}
                  max={250}
                  onChange={(e) =>
                    setLongWindow(Number(e.target.value) || 50)
                  }
                  className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-900"
                />
              </div>
            </>
          )}
          <div className="md:col-span-4 md:flex md:justify-end">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-zinc-800 disabled:opacity-60"
            >
              {isLoading ? "Running…" : "Run backtest"}
            </button>
          </div>
        </form>
        {error && (
          <p className="mt-2 text-xs text-red-600">
            {error}
          </p>
        )}
      </section>

      {result && (
        <section className="grid gap-4 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
          <div className="space-y-3">
            <div className="rounded-lg border border-zinc-200 bg-white/80 p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Summary
              </p>
              <p className="mt-2 text-sm text-zinc-700">
                Symbol:{" "}
                <span className="font-semibold text-zinc-900">
                  {result.symbol}
                </span>
              </p>
              <p className="mt-1 text-sm text-zinc-700">
                Strategy:{" "}
                <span className="font-semibold text-zinc-900">
                  {result.strategy === "buy-and-hold"
                    ? "Buy & Hold"
                    : "SMA Crossover"}
                </span>
              </p>
              <p className="mt-2 text-sm text-zinc-700">
                Total return:{" "}
                <span
                  className={
                    result.totalReturn > 0
                      ? "font-semibold text-emerald-600"
                      : result.totalReturn < 0
                        ? "font-semibold text-red-600"
                        : "font-semibold text-zinc-900"
                  }
                >
                  {result.totalReturn > 0 ? "+" : ""}
                  {result.totalReturn.toFixed(2)}%
                </span>
              </p>
              <p className="mt-1 text-sm text-zinc-700">
                Max drawdown:{" "}
                <span className="font-semibold text-zinc-900">
                  {result.maxDrawdown.toFixed(2)}%
                </span>
              </p>
              <p className="mt-1 text-sm text-zinc-700">
                Trades:{" "}
                <span className="font-semibold text-zinc-900">
                  {result.trades.length}
                </span>
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-white/80 p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Trades
              </p>
              <div className="mt-2 max-h-48 space-y-1 overflow-y-auto text-sm">
                {result.trades.length === 0 && (
                  <p className="text-zinc-500">No trades executed.</p>
                )}
                {result.trades.map((trade, index) => (
                  <div
                    key={`${trade.date}-${index}`}
                    className="flex items-center justify-between rounded-md bg-zinc-50 px-2 py-1"
                  >
                    <span className="text-xs text-zinc-500">
                      {trade.date}
                    </span>
                    <span
                      className={
                        trade.type === "buy"
                          ? "text-xs font-medium text-emerald-600"
                          : "text-xs font-medium text-red-600"
                      }
                    >
                      {trade.type.toUpperCase()} @{" "}
                      {trade.price.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white/80 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-zinc-800">
                Equity curve (normalized to 100)
              </h2>
            </div>
            <div className="mt-3 h-72">
              {result.equityCurve.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-500">
                  No equity points available.
                </p>
              ) : (
                <svg
                  viewBox="0 0 400 240"
                  className="h-full w-full text-zinc-900"
                  role="img"
                  aria-label="Backtest equity curve chart"
                >
                  <rect
                    x="0"
                    y="0"
                    width="400"
                    height="240"
                    fill="white"
                  />
                  {(() => {
                    const values = result.equityCurve.map((p) => p.equity);
                    const min = Math.min(...values);
                    const max = Math.max(...values);
                    const range = max - min || 1;
                    const paddingX = 24;
                    const paddingY = 16;
                    const width = 400 - paddingX * 2;
                    const height = 240 - paddingY * 2;

                    const points = result.equityCurve.map((p, index) => {
                      const x =
                        paddingX +
                        (index /
                          Math.max(result.equityCurve.length - 1, 1)) *
                          width;
                      const y =
                        paddingY +
                        height -
                        ((p.equity - min) / range) * height;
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
                            240 - paddingY
                          } ${400 - paddingX},${240 - paddingY}`}
                          fill="none"
                          stroke="#e4e4e7"
                          strokeWidth="1"
                        />
                        <path
                          d={pathD}
                          fill="none"
                          stroke="#4f46e5"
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
      )}
    </div>
  );
}

