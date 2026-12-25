import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { aiPost, aiErrorMessage } from "@/lib/ai";
import { AiModal, Bullets, Failed, Loading, Section, aiTriggerClass } from "./ai/parts";

interface Props {
  stock: string;
  avg_price: number;
  shares: number;
  ltp: number;
  market?: "US" | "IN";
}

interface Result {
  pros: Record<string, string>;
  cons: Record<string, string>;
  suggestion: string;
}

export default function AnalyzeDialog({ stock, avg_price, shares, ltp, market = "US" }: Props) {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = market === "IN" ? stock.replace(/\.NS$/, "") : stock;

  const run = async () => {
    setLoading(true); setError(null);
    try {
      if (!stock || avg_price <= 0 || shares <= 0 || ltp <= 0) throw new Error("missing values");
      const res = await aiPost("analyze", { symbol: stock, avg_price, shares, ltp, market });
      setResult(res.data.analysis);
    } catch (e) {
      console.error("Stock analysis failed", e);
      setError(aiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" aria-label={`Analyze ${name}`} onClick={run} className={aiTriggerClass}>Analyze</Button>
      </DialogTrigger>
      <AiModal title={`${name}: how your position looks`} description={`${shares} ${shares === 1 ? "share" : "shares"} bought at an average of ${avg_price.toLocaleString()}, now ${ltp.toLocaleString()}.`}>
        {loading && <Loading label={`Analysing ${name}...`} />}
        {error && !loading && <Failed message={error} onRetry={run} />}
        {result && !loading && (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              <Section title="In its favour"><Bullets tone="good" items={Object.values(result.pros)} /></Section>
              <Section title="Against it"><Bullets tone="bad" items={Object.values(result.cons)} /></Section>
            </div>
            <Section title="Suggestion"><p>{result.suggestion}</p></Section>
          </>
        )}
      </AiModal>
    </Dialog>
  );
}
