import { createElement as h, type ComponentType, type ReactNode } from "react";
import { topUSStocks } from "@/data/TopUSStocksList";
import { topIndianStocks } from "@/data/TopIndianStocksList";
import { inr, usd } from "@/lib/theme";
import AnalyzeDialog from "@/components/AnalayzeDialog";
import SellDialog from "@/components/SellDialog";
import SellDialogForIndianStocks from "@/components/SellDialogForIndianStocks";
import AnalyzePortfolioDialog from "@/components/AnalyzePortfolioDialog";
import AnalyzePortfolioIndiaDialog from "@/components/AnalyzePortfolioDialogIndia";
import SuggestStocks from "@/components/SuggestStocks";
import SuggestStocksIndia from "@/components/SuggestStocksIndia";
import { InteractiveStockChart } from "@/components/Graph";
import { InteractiveIndianStockChart } from "@/components/IndianStockGraph";

/** One holding, in the same shape for both markets. */
export interface Holding {
  ticker: string;
  name?: string;
  shares: number;
  avgCost: number;
  price: number;
  value: number;
  /** The live price couldn't be loaded, so price and value are the holding's cost. */
  stale: boolean;
  /** ISO timestamps of the first and the most recent purchase. */
  firstBought: string | null;
  lastBought: string | null;
}

/** Everything that differs between the US and India portfolio pages. */
export interface Market {
  code: "US" | "IN";
  title: string;
  money: (n: number) => string;
  /** Short name of a ticker as shown to people (India tickers end in .NS). */
  label: (ticker: string) => string;
  portfolioPath: string;
  panel: {
    list: { ticker: string; name: string }[];
    listTitle: string;
    searchLabel: string;
    searchPath: string;
    quotePath: string;
    buyPath: string;
    /** Symbol the backend expects for quote and buy requests. */
    symbol: (ticker: string) => string;
  };
  /** Raw API stock → Holding. */
  toHolding: (raw: any) => Holding; // eslint-disable-line @typescript-eslint/no-explicit-any
  Chart: ComponentType<{ ticker: string }>;
  renderAnalyze: (h: Holding) => ReactNode;
  renderSell: (h: Holding, onComplete: () => void) => ReactNode;
  renderPortfolioAi: (p: { cash: number; total: number; stocks: any[] }) => ReactNode; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export const usMarket: Market = {
  code: "US",
  title: "US portfolio",
  money: usd,
  label: (t) => t,
  portfolioPath: "/portfolio",
  panel: {
    list: topUSStocks,
    listTitle: "Popular US stocks",
    searchLabel: "Search US stocks",
    searchPath: "/ussearch",
    quotePath: "/quote",
    buyPath: "/buy",
    symbol: (t) => t,
  },
  toHolding: (s) => ({
    ticker: s.ticker, shares: s.totalshares, avgCost: s.avg_purcase_price,
    price: s.current_price, value: s.current_value,
    stale: Boolean(s.price_stale), firstBought: s.first_bought ?? null, lastBought: s.last_bought ?? null,
  }),
  Chart: InteractiveStockChart,
  renderAnalyze: (x) => h(AnalyzeDialog, { stock: x.ticker, avg_price: x.avgCost, ltp: x.price, shares: x.shares }),
  renderSell: (x, onComplete) => h(SellDialog, { stock: x.ticker, totalShares: x.shares, onComplete }),
  renderPortfolioAi: (p) => [
    h(AnalyzePortfolioDialog, { key: "a", ...p }),
    h(SuggestStocks, { key: "s", ...p }),
  ],
};

export const indiaMarket: Market = {
  code: "IN",
  title: "India portfolio",
  money: inr,
  label: (t) => t.split(".")[0],
  portfolioPath: "/indianportfolio",
  panel: {
    list: topIndianStocks,
    listTitle: "Nifty 50",
    searchLabel: "Search NSE stocks",
    searchPath: "/indiansearch",
    quotePath: "/indianquote",
    buyPath: "/buyindianstock",
    symbol: (t) => t.split(".")[0],
  },
  toHolding: (s) => ({
    ticker: s.ticker, name: s.name, shares: s.totalShares, avgCost: s.avg_purchase_price,
    price: s.current_price, value: s.current_value,
    stale: Boolean(s.price_stale), firstBought: s.first_bought ?? null, lastBought: s.last_bought ?? null,
  }),
  Chart: InteractiveIndianStockChart,
  renderAnalyze: (x) => h(AnalyzeDialog, { stock: x.ticker, avg_price: x.avgCost, ltp: x.price, shares: x.shares, market: "IN" }),
  renderSell: (x, onComplete) => h(SellDialogForIndianStocks, { stock: x.ticker, totalShares: x.shares, onComplete }),
  renderPortfolioAi: (p) => [
    h(AnalyzePortfolioIndiaDialog, { key: "a", ...p }),
    h(SuggestStocksIndia, { key: "s", ...p }),
  ],
};
