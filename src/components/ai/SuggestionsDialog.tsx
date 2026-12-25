import { useState } from "react";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { aiPost, aiErrorMessage } from "@/lib/ai";
import { AiModal, Chip, Facts, Failed, Loading, Section, aiTriggerClass } from "./parts";
import type { PortfolioStock } from "./PortfolioAnalysisDialog";

interface Props { total: number; cash: number; stocks: PortfolioStock[]; market: "US" | "IN" }

interface Result {
  portfolio_analysis: { risk_profile: string; investment_style: string; sector_exposure: string };
  recommendations: Record<string, { ticker: string; name: string; sector: string; investment_duration: string; reason: string; suggested_allocation: string }>;
  existing_holdings: { advice: string };
}

export default function SuggestionsDialog({ total, cash, stocks, market }: Props) {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setLoading(true); setError(null);
    try {
      const res = await aiPost("suggest-stocks", { total, stocks, cash, market });
      setResult(res.data.analysis);
    } catch (e) {
      console.error("Stock suggestions failed", e);
      setError(aiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const clear = () => { setResult(null); setError(null); };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" onClick={run} disabled={stocks.length === 0} className={aiTriggerClass}>
          {stocks.length > 0 ? "Suggest Stocks" : "Buy a stock to get suggestions"}
        </Button>
      </DialogTrigger>
      <AiModal
        title="Stock ideas"
        description="Where your spare cash could go, based on what you already hold."
        actions={
          <Button variant="outline" onClick={clear} disabled={loading || (!result && !error)} className="h-11 border-[#0F2238] bg-white font-semibold text-[#0F2238]">
            Clear results
          </Button>
        }
      >
        {loading && <Loading label="Looking for ideas that fit your portfolio..." />}
        {error && !loading && <Failed message={error} onRetry={run} />}
        {result && !loading && (
          <>
            <Section title="Your profile">
              <Facts items={[
                ["Risk", result.portfolio_analysis.risk_profile],
                ["Style", result.portfolio_analysis.investment_style],
                ["Sector exposure", result.portfolio_analysis.sector_exposure],
              ]} />
            </Section>
            <section aria-label="Suggested stocks">
              <h3 className="font-['Bricolage_Grotesque',sans-serif] mb-2 text-lg font-bold">Ideas to consider</h3>
              <ul className="grid gap-3 md:grid-cols-2">
                {Object.entries(result.recommendations).map(([key, r]) => (
                  <li key={key} className="rounded-lg border border-[#0F2238]/20 bg-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold">{r.ticker.replace(/\.NS$/, "")}</p>
                        <p className="text-sm text-[#546A82]">{r.name}</p>
                      </div>
                      <Chip>{r.suggested_allocation}</Chip>
                    </div>
                    <p className="mt-3">{r.reason}</p>
                    <p className="mt-3 text-sm text-[#546A82]">{r.sector} · hold {r.investment_duration}</p>
                  </li>
                ))}
              </ul>
            </section>
            <Section title="Your current holdings">
              <p>{result.existing_holdings.advice}</p>
            </Section>
          </>
        )}
      </AiModal>
    </Dialog>
  );
}
