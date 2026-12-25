import SuggestionsDialog from "./ai/SuggestionsDialog";

interface IndiaStock { ticker: string; totalShares: number; avg_purchase_price: number; current_price: number }

export default function SuggestStocksIndia({ total, cash, stocks }: { total: number; cash: number; stocks: IndiaStock[] }) {
  const normalised = stocks.map((s) => ({
    ticker: s.ticker, totalshares: s.totalShares, avg_purcase_price: s.avg_purchase_price, current_price: s.current_price,
  }));
  return <SuggestionsDialog total={total} cash={cash} stocks={normalised} market="IN" />;
}
