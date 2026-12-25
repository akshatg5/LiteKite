import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Sparkles, XCircle } from "lucide-react";
import { DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/theme";

/** Outline button that opens an AI dialog. Same look as the other secondary buttons. */
export const aiTriggerClass =
  "h-11 border-[#0F2238] bg-white font-semibold text-[#0F2238] hover:bg-[#0F2238] hover:text-white disabled:opacity-50";

/** Shared shell for every AI dialog: header, scrolling body, and a footer that always carries the disclaimer. */
export function AiModal({ title, description, children, actions }: { title: string; description: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <DialogContent className={`${t.page} flex max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-3xl flex-col gap-0 rounded-lg border border-[#0F2238] p-0 shadow-[6px_6px_0_0_#0F2238] sm:rounded-lg`}>
      <div className="border-b border-[#0F2238]/20 px-5 pb-4 pt-5 pr-14 md:px-7">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#546A82]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> AI analysis
        </p>
        <DialogTitle className={`${t.display} mt-1 text-2xl leading-tight`}>{title}</DialogTitle>
        <DialogDescription className={`mt-1 ${t.muted}`}>{description}</DialogDescription>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 md:px-7">{children}</div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0F2238]/20 px-5 py-3 md:px-7">
        <p className={`max-w-md text-xs ${t.muted}`}>
          Written by Google Gemini for learning in a simulated exchange. It can be wrong and isn't financial advice.
        </p>
        {actions}
      </div>
    </DialogContent>
  );
}

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section aria-label={title}>
    <h3 className={`${t.display} mb-2 text-lg`}>{title}</h3>
    <div className="rounded-lg border border-[#0F2238]/20 bg-white p-4">{children}</div>
  </section>
);

/** Label on the left, value below it. Reads cleanly on mobile. */
export const Facts = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="space-y-3">
    {items.map(([label, value]) => (
      <div key={label}>
        <dt className={`text-sm font-semibold ${t.muted}`}>{label}</dt>
        <dd className="mt-0.5">{value}</dd>
      </div>
    ))}
  </dl>
);

export const Bullets = ({ items, tone }: { items: string[]; tone?: "good" | "bad" }) => (
  <ul className="space-y-2">
    {items.map((item, i) => (
      <li key={i} className="flex gap-2.5">
        {tone === "good" ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0B7A50]" aria-label="Positive" />
          : tone === "bad" ? <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C23535]" aria-label="Negative" />
          : <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F2238]" aria-hidden="true" />}
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export const Chip = ({ children }: { children: ReactNode }) => (
  <span className="inline-block rounded-md border border-[#0F2238] bg-[#FFC83D] px-2 py-0.5 text-sm font-semibold text-[#0F2238]">{children}</span>
);

export function Loading({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite">
      <p className="font-semibold">{label}</p>
      <p className={`text-sm ${t.muted}`}>This usually takes a few seconds.</p>
      <div className="mt-4 space-y-3" aria-hidden="true">
        {[100, 85, 92, 60].map((w, i) => (
          <div key={i} className="h-4 animate-pulse rounded bg-[#0F2238]/10" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

export const Failed = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div role="alert" className="rounded-lg border border-[#C23535] bg-white p-4">
    <p className="flex items-center gap-2 font-semibold text-[#C23535]"><AlertCircle className="h-5 w-5" aria-hidden="true" /> The analysis didn't load</p>
    <p className="mt-1">{message}</p>
    <Button onClick={onRetry} className={`${t.primary} mt-3 h-11 px-5`}>Try again</Button>
  </div>
);

/** "7/10: reason" -> a big score and the reason. Falls back to plain text if the model words it differently. */
export function Score({ text }: { text: string }) {
  const m = text.match(/^\s*(\d+(?:\.\d+)?)\s*(?:\/\s*10)?\s*[:\-–.,]?\s*(.*)$/s);
  if (!m || Number(m[1]) > 10) return <>{text}</>;
  return (
    <span className="flex items-baseline gap-3">
      <span className={`${t.display} text-3xl`} aria-label={`${m[1]} out of 10`}>{m[1]}<span className={`text-base ${t.muted}`}>/10</span></span>
      <span>{m[2]}</span>
    </span>
  );
}
