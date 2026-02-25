import type { HistoricalBar } from "./stockApi";

export type BacktestStrategy = "buy-and-hold" | "sma-crossover";

export type BacktestParams = {
  symbol: string;
  strategy: BacktestStrategy;
  shortWindow?: number;
  longWindow?: number;
};

export type Trade = {
  date: string;
  type: "buy" | "sell";
  price: number;
};

export type EquityPoint = {
  date: string;
  equity: number;
};

export type BacktestResult = {
  symbol: string;
  strategy: BacktestStrategy;
  equityCurve: EquityPoint[];
  trades: Trade[];
  totalReturn: number;
  maxDrawdown: number;
};

function computeMaxDrawdown(equityCurve: EquityPoint[]): number {
  let peak = equityCurve[0]?.equity ?? 1;
  let maxDd = 0;

  for (const point of equityCurve) {
    if (point.equity > peak) {
      peak = point.equity;
    }
    const drawdown = (peak - point.equity) / peak;
    if (drawdown > maxDd) maxDd = drawdown;
  }

  return maxDd;
}

export function runBuyAndHold(prices: HistoricalBar[], symbol: string): BacktestResult {
  if (prices.length === 0) {
    return {
      symbol,
      strategy: "buy-and-hold",
      equityCurve: [],
      trades: [],
      totalReturn: 0,
      maxDrawdown: 0,
    };
  }

  const sorted = [...prices].sort((a, b) => (a.date < b.date ? -1 : 1));
  const startPrice = sorted[0].close;
  const equityCurve: EquityPoint[] = sorted.map((bar) => ({
    date: bar.date,
    equity: (bar.close / startPrice) * 100,
  }));

  const totalReturn = (sorted[sorted.length - 1].close / startPrice - 1) * 100;
  const maxDrawdown = computeMaxDrawdown(equityCurve) * 100;

  const trades: Trade[] = [
    { date: sorted[0].date, type: "buy", price: startPrice },
    {
      date: sorted[sorted.length - 1].date,
      type: "sell",
      price: sorted[sorted.length - 1].close,
    },
  ];

  return {
    symbol,
    strategy: "buy-and-hold",
    equityCurve,
    trades,
    totalReturn,
    maxDrawdown,
  };
}

export function runMovingAverageCrossover(
  prices: HistoricalBar[],
  symbol: string,
  shortWindow = 20,
  longWindow = 50,
): BacktestResult {
  if (prices.length === 0) {
    return {
      symbol,
      strategy: "sma-crossover",
      equityCurve: [],
      trades: [],
      totalReturn: 0,
      maxDrawdown: 0,
    };
  }

  const sorted = [...prices].sort((a, b) => (a.date < b.date ? -1 : 1));
  const closes = sorted.map((p) => p.close);

  function sma(index: number, window: number): number | null {
    if (index + 1 < window) return null;
    const slice = closes.slice(index + 1 - window, index + 1);
    const sum = slice.reduce((acc, v) => acc + v, 0);
    return sum / window;
  }

  const trades: Trade[] = [];
  const equityCurve: EquityPoint[] = [];
  let position = 0;
  let cash = 100;

  for (let i = 0; i < sorted.length; i++) {
    const bar = sorted[i];
    const short = sma(i, shortWindow);
    const long = sma(i, longWindow);

    if (short == null || long == null) {
      equityCurve.push({ date: bar.date, equity: cash + position * bar.close });
      continue;
    }

    if (short > long && position === 0) {
      position = cash / bar.close;
      cash = 0;
      trades.push({ date: bar.date, type: "buy", price: bar.close });
    } else if (short < long && position > 0) {
      cash = position * bar.close;
      position = 0;
      trades.push({ date: bar.date, type: "sell", price: bar.close });
    }

    const equity = cash + position * bar.close;
    equityCurve.push({ date: bar.date, equity });
  }

  const finalPrice = sorted[sorted.length - 1].close;
  const finalEquity = cash + position * finalPrice;
  const totalReturn = ((finalEquity - 100) / 100) * 100;
  const normalizedCurve =
    equityCurve.length === 0
      ? []
      : equityCurve.map((p) => ({
          date: p.date,
          equity: (p.equity / equityCurve[0]!.equity) * 100,
        }));
  const maxDrawdown = computeMaxDrawdown(normalizedCurve) * 100;

  return {
    symbol,
    strategy: "sma-crossover",
    equityCurve: normalizedCurve,
    trades,
    totalReturn,
    maxDrawdown,
  };
}

