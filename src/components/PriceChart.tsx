import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Sparkles } from "lucide-react";
import url from "@/lib/url";
import { aiPost } from "@/lib/ai";
import { t, pct } from "@/lib/theme";
import type { Market } from "@/lib/markets";
import { Button } from "@/components/ui/button";

interface Candle { date: string; open: number; high: number; low: number; close: number; volume: number }
interface Point { date: string; close?: number; projected?: number }

// Trading days: about a month and about three months of daily candles.
const RANGES = [{ label: "1M", n: 22 }, { label: "3M", n: 66 }] as const;
const GAIN = "#0B7A50", LOSS = "#C23535", INK = "#0F2238", STRING = "#546A82";

export function PriceChart({ market, ticker, onLast }: { market: Market; ticker: string; onLast?: (price: number, date: string) => void }) {
  const [candles, setCandles] = useState<Candle[] | null>(null);
  const [error, setError] = useState(false);
  const [count, setCount] = useState<number>(66);
  const [projection, setProjection] = useState<Candle[]>([]);
  const [projecting, setProjecting] = useState(false);
  const [projectionError, setProjectionError] = useState(false);

  const load = async () => {
    setError(false); setCandles(null); setProjection([]);
    try {
      const res = await axios.get<Candle[]>(`${url}${market.paths.chart}/${encodeURIComponent(ticker)}`, {
        headers: { Authorization: localStorage.getItem("token") },
      });
      setCandles([...res.data].sort((a, b) => a.date.localeCompare(b.date)));
    } catch {
      setError(true);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [ticker, market.code]);

  useEffect(() => {
    if (candles?.length && onLast) onLast(candles[candles.length - 1].close, candles[candles.length - 1].date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles]);

  const visible = useMemo(() => (candles ?? []).slice(-count), [candles, count]);
  const data: Point[] = useMemo(() => {
    const base: Point[] = visible.map((c) => ({ date: c.date, close: c.close }));
    if (!projection.length || !base.length) return base;
    const last = base[base.length - 1];
    base[base.length - 1] = { ...last, projected: last.close }; // join the dashed line to the real one
    return [...base, ...projection.map((p) => ({ date: p.date, projected: p.close }))];
  }, [visible, projection]);

  const project = async () => {
    if (!candles) return;
    setProjecting(true); setProjectionError(false);
    try {
      const res = await aiPost("stock-prediction", { symbol: ticker, graph_data: candles.slice(-60) });
      setProjection(res.data.analysis.predictions);
    } catch {
      setProjectionError(true);
    } finally {
      setProjecting(false);
    }
  };

  if (error) {
    return (
      <div role="alert" className="flex h-72 flex-col items-center justify-center gap-3 text-center">
        <p>The price history didn't load.</p>
        <Button className={`${t.primary} h-11 px-5`} onClick={load}>Try again</Button>
      </div>
    );
  }
  if (!candles) return <div role="status" className={`flex h-72 items-center justify-center ${t.muted}`}>Loading price history...</div>;
  if (!visible.length) return <div className={`flex h-72 items-center justify-center ${t.muted}`}>No price history for this stock yet.</div>;

  const rangeText = count <= 22 ? "1 month" : "3 months";
  const first = visible[0].close, last = visible[visible.length - 1].close;
  const up = last >= first;
  const color = up ? GAIN : LOSS;
  const closes = data.flatMap((d) => [d.close, d.projected]).filter((v): v is number => typeof v === "number");
  const lo = Math.min(...closes), hi = Math.max(...closes), pad = (hi - lo) * 0.08 || 1;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={`font-semibold ${up ? "text-[#0B7A50]" : "text-[#C23535]"}`}>
          {up ? "+" : ""}{market.money(last - first)} ({pct(last - first, first)}) over {rangeText}
        </p>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="Chart range" className="flex rounded-md border border-[#0F2238]">
            {RANGES.map((r) => (
              <button key={r.label} onClick={() => setCount(r.n)} aria-pressed={count === r.n}
                className={`min-h-10 px-4 text-sm font-semibold first:rounded-l-[5px] last:rounded-r-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] ${count === r.n ? "bg-[#0F2238] text-white" : "bg-white text-[#0F2238]"}`}>
                {r.label}
              </button>
            ))}
          </div>
          <Button variant="outline" disabled={projecting || candles.length < 10} onClick={projection.length ? () => setProjection([]) : project}
            className="h-10 border-[#0F2238] bg-white font-semibold text-[#0F2238] hover:bg-[#0F2238] hover:text-white">
            <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
            {projecting ? "Projecting..." : projection.length ? "Hide AI projection" : "AI projection"}
          </Button>
        </div>
      </div>
      {projectionError && <p role="alert" className="mt-2 text-sm text-[#C23535]">The AI projection didn't load. Try again in a minute.</p>}

      <div className="mt-4 h-72 w-full" role="img" aria-label={`${market.label(ticker)} price over the last ${rangeText}, from ${market.money(first)} to ${market.money(last)}`}>
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="fillClose" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={INK} strokeOpacity={0.08} />
            <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={48} tick={{ fill: STRING, fontSize: 12 }}
              tickFormatter={(d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" })} />
            <YAxis domain={[lo - pad, hi + pad]} orientation="right" tickLine={false} axisLine={false} width={64}
              tick={{ fill: STRING, fontSize: 12 }} tickFormatter={(v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 0 })} />
            <Tooltip cursor={{ stroke: INK, strokeOpacity: 0.3 }}
              contentStyle={{ border: `1px solid ${INK}`, borderRadius: 6, boxShadow: "none" }}
              labelFormatter={(d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
              formatter={(v: number, name: string) => [market.money(v), name === "projected" ? "AI projection" : "Close"]} />
            <ReferenceLine y={first} stroke={STRING} strokeDasharray="2 4" />
            <Area type="monotone" dataKey="close" stroke={color} strokeWidth={2} fill="url(#fillClose)" dot={false} isAnimationActive={false} connectNulls={false} />
            {projection.length > 0 && <Area type="monotone" dataKey="projected" stroke={INK} strokeWidth={2} strokeDasharray="5 4" fill="none" dot={false} isAnimationActive={false} connectNulls={false} />}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {projection.length > 0 && (
        <p className={`mt-2 text-sm ${t.muted}`}>The dashed line is an AI-generated illustration of the next 15 trading days. It is not a forecast or financial advice.</p>
      )}
    </div>
  );
}
