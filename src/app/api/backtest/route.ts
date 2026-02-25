import { NextResponse } from "next/server";
import { getHistoricalPrices } from "@/lib/stockApi";
import {
  runBuyAndHold,
  runMovingAverageCrossover,
  type BacktestStrategy,
} from "@/lib/backtest";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    symbol?: string;
    strategy?: BacktestStrategy;
    shortWindow?: number;
    longWindow?: number;
  };

  const symbol = body.symbol?.toUpperCase();
  const strategy = body.strategy ?? "buy-and-hold";

  if (!symbol) {
    return NextResponse.json(
      { error: "Symbol is required" },
      { status: 400 },
    );
  }

  try {
    const prices = await getHistoricalPrices(symbol, "1Y");

    const result =
      strategy === "sma-crossover"
        ? runMovingAverageCrossover(
            prices,
            symbol,
            body.shortWindow ?? 20,
            body.longWindow ?? 50,
          )
        : runBuyAndHold(prices, symbol);

    return NextResponse.json({ result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to run backtest";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

