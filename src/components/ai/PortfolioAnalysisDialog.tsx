import { useState } from "react";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { aiPost, aiErrorMessage } from "@/lib/ai";
import { AiModal, Bullets, Chip, Facts, Failed, Loading, Score, Section, aiTriggerClass } from "./parts";

export interface PortfolioStock { ticker: string; totalshares: number; avg_purcase_price: number; current_price: number }
interface Props { total: number; cash: number; stocks: PortfolioStock[]; market: "US" | "IN" }

interface Result {
  portfolio_health: { diversification_score: string; risk_assessment: string; sector_balance: string };
  stock_analysis: Record<string, { outlook: string; suggestion: string }>;
  recommendations: { immediate_actions: string[]; rebalancing: string; cash_strategy: string };
  market_context: { current_environment: string; opportunities: string[]; risks: string[] };
}

export default function PortfolioAnalysisDialog({ total, cash, stocks, market }: Props) {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setLoading(true); setError(null);
    try {
      const res = await aiPost("portfolio-analyze", { total, stocks, cash, market });
      setResult(res.data.analysis);
    } catch (e) {
      console.error("Portfolio analysis failed", e);
      setError(aiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" onClick={run} disabled={stocks.length === 0} className={aiTriggerClass}>Analyze Portfolio</Button>
      </DialogTrigger>
      <AiModal title="Portfolio analysis" description="How balanced your holdings are, where the risk sits, and what to look at next.">
        {loading && <Loading label="Analysing your portfolio..." />}
        {error && !loading && <Failed message={error} onRetry={run} />}
        {result && !loading && (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              <Section title="Portfolio health">
                <Facts items={[
                  ["Diversification", <Score key="d" text={result.portfolio_health.diversification_score} />],
                  ["Risk", result.portfolio_health.risk_assessment],
                  ["Sector balance", result.portfolio_health.sector_balance],
                ]} />
              </Section>
              <Section title="Your holdings">
                <ul className="space-y-3">
                  {Object.entries(result.stock_analysis).map(([ticker, d]) => (
                    <li key={ticker} className="border-b border-[#0F2238]/10 pb-3 last:border-b-0 last:pb-0">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">{ticker.replace(/\.NS$/, "")} <Chip>{d.suggestion}</Chip></p>
                      <p className="mt-1">{d.outlook}</p>
                    </li>
                  ))}
                </ul>
              </Section>
            </div>
            <Section title="What to do next">
              <Facts items={[
                ["Right now", <Bullets key="a" items={result.recommendations.immediate_actions} />],
                ["Rebalancing", result.recommendations.rebalancing],
                ["Cash", result.recommendations.cash_strategy],
              ]} />
            </Section>
            <Section title="Market backdrop">
              <Facts items={[
                ["Where things stand", result.market_context.current_environment],
                ["Opportunities", <Bullets key="o" tone="good" items={result.market_context.opportunities} />],
                ["Risks", <Bullets key="r" tone="bad" items={result.market_context.risks} />],
              ]} />
            </Section>
          </>
        )}
      </AiModal>
    </Dialog>
  );
}
