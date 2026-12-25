import SuggestionsDialog from "./ai/SuggestionsDialog";
import type { PortfolioStock } from "./ai/PortfolioAnalysisDialog";

export default function SuggestStocks({ total, cash, stocks }: { total: number; cash: number; stocks: PortfolioStock[] }) {
  return <SuggestionsDialog total={total} cash={cash} stocks={stocks} market="US" />;
}
