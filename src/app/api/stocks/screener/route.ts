import { NextResponse } from "next/server";
import { screenStocks } from "@/lib/stockApi";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const minPrice = searchParams.get("minPrice");
  const maxPrice = searchParams.get("maxPrice");
  const minVolume = searchParams.get("minVolume");
  const marketCapCategory = searchParams.get("marketCapCategory");

  try {
    const results = await screenStocks({
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minVolume: minVolume ? Number(minVolume) : undefined,
      marketCapCategory:
        marketCapCategory === "small" ||
        marketCapCategory === "mid" ||
        marketCapCategory === "large"
          ? marketCapCategory
          : undefined,
    });

    return NextResponse.json({ results });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to run screener";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

