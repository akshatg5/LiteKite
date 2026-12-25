import { createElement as h, type ReactNode } from "react";
import { topUSStocks } from "@/data/TopUSStocksList";
import { topIndianStocks } from "@/data/TopIndianStocksList";
import { inr, usd } from "@/lib/theme";
import AnalyzeDialog from "@/components/AnalayzeDialog";
import AnalyzePortfolioDialog from "@/components/AnalyzePortfolioDialog";
import AnalyzePortfolioIndiaDialog from "@/components/AnalyzePortfolioDialogIndia";
import SuggestStocks from "@/components/SuggestStocks";
import SuggestStocksIndia from "@/components/SuggestStocksIndia";

export type MarketCode = "US" | "IN";
export type Side = "buy" | "sell";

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

/** Everything that differs between the US and India markets. */
export interface Market {
  code: MarketCode;
  title: string;
  currency: "USD" | "INR";
  money: (n: number) => string;
  /** Short name of a ticker as shown to people (India tickers may end in .NS). */
  label: (ticker: string) => string;
  /** Symbol the backend expects in quote, buy and sell requests. */
  symbol: (ticker: string) => string;
  popular: { ticker: string; name: string }[];
  searchLabel: string;
  paths: {
    portfolio: string;
    search: string;
    quote: string;
    buy: string;
    sell: string;
    chart: string; // GET {chart}/{symbol}
    history: string;
  };
  /** Raw API stock → Holding. */
  toHolding: (raw: any) => Holding; // eslint-disable-line @typescript-eslint/no-explicit-any
  renderAnalyze: (h: Holding) => ReactNode;
  renderPortfolioAi: (p: { cash: number; total: number; stocks: any[] }) => ReactNode; // eslint-disable-line @typescript-eslint/no-explicit-any
}

const holding = (s: any, shares: number, avgCost: number): Holding => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
  ticker: s.ticker, name: s.name, shares, avgCost,
  price: s.current_price, value: s.current_value,
  stale: Boolean(s.price_stale), firstBought: s.first_bought ?? null, lastBought: s.last_bought ?? null,
});

export const usMarket: Market = {
  code: "US",
  title: "US portfolio",
  currency: "USD",
  money: usd,
  label: (t) => t,
  symbol: (t) => t,
  popular: topUSStocks,
  searchLabel: "Search US stocks by name or ticker",
  paths: {
    portfolio: "/portfolio", search: "/ussearch", quote: "/quote", buy: "/buy", sell: "/sell",
    chart: "/stock_data", history: "/history",
  },
  toHolding: (s) => holding(s, s.totalshares, s.avg_purcase_price),
  renderAnalyze: (x) => h(AnalyzeDialog, { stock: x.ticker, avg_price: x.avgCost, ltp: x.price, shares: x.shares }),
  renderPortfolioAi: (p) => [
    h(AnalyzePortfolioDialog, { key: "a", ...p }),
    h(SuggestStocks, { key: "s", ...p }),
  ],
};

export const indiaMarket: Market = {
  code: "IN",
  title: "India portfolio",
  currency: "INR",
  money: inr,
  label: (t) => t.split(".")[0],
  symbol: (t) => t.split(".")[0],
  popular: topIndianStocks,
  searchLabel: "Search NSE stocks by name or symbol",
  paths: {
    portfolio: "/indianportfolio", search: "/indiansearch", quote: "/indianquote", buy: "/buyindianstock",
    sell: "/sellindianstock", chart: "/indian_stock_data", history: "/indianstockhistory",
  },
  toHolding: (s) => holding(s, s.totalShares, s.avg_purchase_price),
  renderAnalyze: (x) => h(AnalyzeDialog, { stock: x.ticker, avg_price: x.avgCost, ltp: x.price, shares: x.shares, market: "IN" }),
  renderPortfolioAi: (p) => [
    h(AnalyzePortfolioIndiaDialog, { key: "a", ...p }),
    h(SuggestStocksIndia, { key: "s", ...p }),
  ],
};

export const markets: Record<MarketCode, Market> = { US: usMarket, IN: indiaMarket };

/** Link to the Markets page for a stock, optionally with the order ticket on a side. */
export const tradeLink = (market: MarketCode, ticker: string, side?: Side) =>
  `/markets?m=${market}&s=${encodeURIComponent(market === "IN" ? ticker.split(".")[0] : ticker)}${side ? `&side=${side}` : ""}`;
