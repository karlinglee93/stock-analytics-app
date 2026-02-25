export type Quote = {
  symbol: string;
  price: number;
  changePercent: number | null;
  volume: number | null;
  marketCap: number | null;
};

export type HistoricalBar = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type ScreenerFilters = {
  minPrice?: number;
  maxPrice?: number;
  minVolume?: number;
  marketCapCategory?: "small" | "mid" | "large";
};

export type ScreenerResult = {
  symbol: string;
  name: string;
  price: number;
  volume: number | null;
  marketCap: number | null;
};

const API_KEY = process.env.STOCK_API_KEY;
const BASE_URL = process.env.STOCK_API_BASE_URL ?? "https://www.alphavantage.co";

if (!API_KEY) {
  console.warn("STOCK_API_KEY is not set. Stock data requests will fail until it is configured.");
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { next: { revalidate: 60 } });

  if (!res.ok) {
    throw new Error(`Stock API request failed with status ${res.status}`);
  }

  const data = (await res.json()) as any;

  if ("Error Message" in data || "Note" in data) {
    const message = (data as any)["Error Message"] ?? (data as any)["Note"] ?? "Unknown API error";
    throw new Error(String(message));
  }

  return data as T;
}

export async function getQuote(symbol: string): Promise<Quote> {
  if (!API_KEY) {
    throw new Error("STOCK_API_KEY is not configured");
  }

  const url = `${BASE_URL}/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(
    symbol.toUpperCase(),
  )}&apikey=${API_KEY}`;

  const data = await fetchJson<{ "Global Quote": Record<string, string> }>(url);
  const quote = data["Global Quote"] ?? {};

  const price = Number(quote["05. price"] ?? NaN);
  const changePercentRaw = quote["10. change percent"];

  return {
    symbol: quote["01. symbol"] ?? symbol.toUpperCase(),
    price: isFinite(price) ? price : 0,
    changePercent: changePercentRaw
      ? Number(changePercentRaw.replace("%", "")) || null
      : null,
    volume: quote["06. volume"] ? Number(quote["06. volume"]) || null : null,
    marketCap: null,
  };
}

export async function getHistoricalPrices(
  symbol: string,
  range: "1M" | "3M" | "6M" | "1Y",
): Promise<HistoricalBar[]> {
  if (!API_KEY) {
    throw new Error("STOCK_API_KEY is not configured");
  }

  // Use the official Alpha Vantage DAILY time series endpoint:
  // https://www.alphavantage.co/documentation/#daily
  const url = `${BASE_URL}/query?function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(
    symbol.toUpperCase(),
  )}&apikey=${API_KEY}`;

  const data = await fetchJson<{
    "Time Series (Daily)": Record<string, Record<string, string>>;
  }>(url);

  const series = data["Time Series (Daily)"] ?? {};

  // If the API didn't return any time series data, surface this as an error
  // instead of silently returning an empty array so the UI can show a message.
  const entries = Object.entries(series);
  if (entries.length === 0) {
    throw new Error(
      `No daily time series data returned for symbol "${symbol.toUpperCase()}". ` +
        "This is usually caused by an invalid symbol, API rate limits, or a temporary upstream issue.",
    );
  }

  const daysBack = {
    "1M": 22,
    "3M": 66,
    "6M": 132,
    "1Y": 264,
  }[range];

  return entries
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .slice(-daysBack)
    .map(([date, bar]) => ({
      date,
      open: Number(bar["1. open"] ?? 0),
      high: Number(bar["2. high"] ?? 0),
      low: Number(bar["3. low"] ?? 0),
      close: Number(bar["4. close"] ?? 0),
      volume: Number(bar["5. volume"] ?? 0),
    }));
}

export async function screenStocks(filters: ScreenerFilters): Promise<ScreenerResult[]> {
  if (!API_KEY) {
    throw new Error("STOCK_API_KEY is not configured");
  }

  const url = `${BASE_URL}/query?function=LISTING_STATUS&state=active&apikey=${API_KEY}`;
  const res = await fetch(url, { next: { revalidate: 3600 } });

  if (!res.ok) {
    throw new Error(`Stock API screener request failed with status ${res.status}`);
  }

  const text = await res.text();
  const lines = text.split("\n").slice(1);

  const parsed: ScreenerResult[] = lines
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 200)
    .map((line) => {
      const cols = line.split(",");
      const symbol = cols[0];
      const name = cols[1] ?? symbol;
      return {
        symbol,
        name,
        price: NaN,
        volume: null,
        marketCap: null,
      } as ScreenerResult;
    });

  const results = parsed.filter((row) => {
    if (!filters.marketCapCategory) return true;
    return true;
  });

  return results;
}

