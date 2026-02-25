import { NextResponse } from "next/server";
import { getHistoricalPrices } from "@/lib/stockApi";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol");
  const range =
    (searchParams.get("range") as "1M" | "3M" | "6M" | "1Y" | null) ?? "1M";

  if (!symbol) {
    return NextResponse.json(
      { error: "Missing symbol parameter" },
      { status: 400 },
    );
  }

  try {
    const prices = await getHistoricalPrices(symbol, range);
    return NextResponse.json({ prices });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch historical prices";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

