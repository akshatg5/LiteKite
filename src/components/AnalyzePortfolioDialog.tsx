import PortfolioAnalysisDialog, { type PortfolioStock } from "./ai/PortfolioAnalysisDialog";

export default function AnalyzePortfolioDialog({ total, cash, stocks }: { total: number; cash: number; stocks: PortfolioStock[] }) {
  return <PortfolioAnalysisDialog total={total} cash={cash} stocks={stocks} market="US" />;
}
