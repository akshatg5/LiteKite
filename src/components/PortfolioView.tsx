import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Info, Plus, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import url from "@/lib/url";
import { t, signed, pct, pnlColor, boughtLines } from "@/lib/theme";
import type { Holding, Market } from "@/lib/markets";
import { MarketPanel } from "@/components/MarketPanel";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface RawPortfolio { stocks: unknown[]; cash: number; total: number }

// Ink at falling strength, so each holding reads without needing new colours. Cash is the accent.
const SHADES = [1, 0.72, 0.5, 0.34, 0.2];
const CASH_COLOR = "#FFC83D";
const MAX_SEGMENTS = 4;

interface Segment { name: string; amount: number; color: string }

function buildSegments(holdings: Holding[], cash: number, label: (t: string) => string): Segment[] {
  const sorted = [...holdings].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, MAX_SEGMENTS);
  const rest = sorted.slice(MAX_SEGMENTS).reduce((s, h) => s + h.value, 0);
  const segs: Segment[] = top.map((h, i) => ({
    name: label(h.ticker), amount: h.value, color: `rgba(15,34,56,${SHADES[i]})`,
  }));
  if (rest > 0) segs.push({ name: "Other", amount: rest, color: `rgba(15,34,56,${SHADES[MAX_SEGMENTS]})` });
  if (cash > 0) segs.push({ name: "Cash", amount: cash, color: CASH_COLOR });
  return segs;
}

export default function PortfolioView({ market }: { market: Market }) {
  const { money, label } = market;
  const [raw, setRaw] = useState<RawPortfolio | null>(null);
  const [failed, setFailed] = useState(false);
  const [chartTicker, setChartTicker] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth >= 1280);
  const { toast } = useToast();
  const navigate = useNavigate();
  const fmt = (n: number) => signed(n, money);

  const fetchPortfolio = async () => {
    setFailed(false);
    try {
      const res = await axios.get(`${url}${market.portfolioPath}`, {
        headers: { Authorization: localStorage.getItem("token") },
      });
      setRaw(res.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) return navigate("/login");
      setFailed(true);
      toast({ title: "Couldn't load your portfolio", variant: "destructive" });
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchPortfolio(); }, []);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanelOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  const holdings = useMemo(() => (raw ? raw.stocks.map(market.toHolding) : []), [raw, market]);
  const segments = useMemo(
    () => (raw ? buildSegments(holdings, raw.cash, label) : []),
    [raw, holdings, label]
  );

  if (!raw) {
    return (
      <div className={`${t.page} flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-3 p-6 text-center`}>
        <p role={failed ? "alert" : "status"}>
          {failed ? "Your portfolio didn't load. Check your connection and try again." : "Loading your holdings..."}
        </p>
        {failed && (
          <Button className={`${t.primary} h-11 px-5`} onClick={fetchPortfolio}>Try again</Button>
        )}
      </div>
    );
  }

  const invested = holdings.reduce((s, h) => s + h.avgCost * h.shares, 0);
  const value = holdings.reduce((s, h) => s + h.value, 0);
  const pnl = value - invested;
  const segTotal = segments.reduce((s, x) => s + x.amount, 0) || 1;
  const verdict = pnl > 0 ? "You're up" : pnl < 0 ? "You're down" : "You're even";

  return (
    <div className={`${t.page} min-h-[calc(100vh-4rem)]`}>
      <div className={`mx-auto grid max-w-[1500px] gap-6 p-4 md:p-8 ${panelOpen ? "xl:grid-cols-[minmax(0,1fr)_24rem]" : ""}`}>
        <div className="min-w-0 space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <h1 className={`${t.display} text-3xl`}>{market.title}</h1>
            {!panelOpen && (
              <Button className={`${t.primary} h-11 gap-2 px-5`} onClick={() => setPanelOpen(true)}>
                <Plus className="h-5 w-5" aria-hidden="true" /> Buy stocks
              </Button>
            )}
          </header>

          {/* The ticket: the result in words on the left, the account on the stub */}
          <section className="grid rounded-xl border border-[#0F2238] bg-white shadow-[8px_8px_0_0_#0F2238] md:grid-cols-[1fr_auto]"
            aria-label="Portfolio summary">
            <div className="p-5 md:p-6">
              {holdings.length > 0 ? (
                <>
                  <p className={`${t.display} text-2xl leading-tight md:text-3xl`}>
                    {verdict} <span className={pnlColor(pnl)}>{fmt(pnl)} ({pct(pnl, invested)})</span>
                  </p>
                  <p className={`mt-1 ${t.muted}`}>on {money(invested)} invested</p>

                  <div className="mt-6" role="img"
                    aria-label={`Where your account is: ${segments.map((s) => `${s.name} ${((s.amount / segTotal) * 100).toFixed(0)}%`).join(", ")}`}>
                    <div className="flex h-4 gap-0.5 overflow-hidden rounded-sm">
                      {segments.map((s) => (
                        <div key={s.name} style={{ width: `${(s.amount / segTotal) * 100}%`, background: s.color }} />
                      ))}
                    </div>
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    {segments.map((s) => (
                      <li key={s.name} className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-sm border border-[#0F2238]/30" style={{ background: s.color }} aria-hidden="true" />
                        {s.name} {((s.amount / segTotal) * 100).toFixed(0)}%
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <p className={`${t.display} text-2xl leading-tight md:text-3xl`}>You have {money(raw.cash)} to invest</p>
                  <p className={`mt-1 max-w-md ${t.muted}`}>Pick a company from the stock list and buy your first shares. It is practice money, so nothing here is real.</p>
                  <Button className={`${t.primary} mt-5 h-11 px-5`} onClick={() => setPanelOpen(true)}>Buy your first stock</Button>
                </>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-4 border-t-2 border-dashed border-[#0F2238] p-5 md:min-w-56 md:grid-cols-1 md:border-l-2 md:border-t-0 md:p-6">
              <div>
                <dt className={`text-sm ${t.muted}`}>Account value</dt>
                <dd className={`${t.display} text-2xl`}>{money(raw.total)}</dd>
              </div>
              <div>
                <dt className={`text-sm ${t.muted}`}>Cash to invest</dt>
                <dd className="text-lg font-semibold">{money(raw.cash)}</dd>
              </div>
            </dl>
          </section>

          {holdings.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              {market.renderPortfolioAi({ cash: raw.cash, total: raw.total, stocks: raw.stocks })}
            </div>
          )}

          {holdings.some((h) => h.stale) && (
            <div role="status" className="flex items-start gap-3 rounded-lg border border-[#0F2238]/30 bg-white p-4">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>
                Live prices for {holdings.filter((h) => h.stale).map((h) => label(h.ticker)).join(", ")} couldn't be loaded.
                Those holdings are shown at what you paid until the price comes back.{" "}
                <button onClick={fetchPortfolio} className="font-semibold underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-[#0F2238]">Refresh prices</button>
              </p>
            </div>
          )}

          {holdings.length > 0 && (
            <section aria-label="Holdings" className="overflow-hidden rounded-lg border border-[#0F2238]/20 bg-white">
              <div className={`hidden border-b border-[#0F2238]/20 px-4 py-3 text-sm font-semibold ${t.muted} ${cols}`}>
                <span>Stock</span><span>Qty</span><span>Avg. cost</span><span>Price</span>
                <span>Value</span><span>Profit / loss</span><span>Actions</span>
              </div>
              <ul>
                {holdings.map((h) => {
                  const cost = h.avgCost * h.shares;
                  const gain = h.stale ? 0 : h.value - cost;
                  const name = label(h.ticker);
                  const bought = boughtLines(h.firstBought, h.lastBought);
                  const boughtText = bought.map((l) => <span key={l} className="block">{l}</span>);
                  const priceText = h.stale ? "Unavailable" : money(h.price);
                  const pnlText = h.stale ? "Unavailable" : fmt(gain);
                  const chartButton = (
                    <button onClick={() => setChartTicker(h.ticker)} title={`Show ${name} price chart`}
                      className={`${t.display} min-h-11 text-lg underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[#0F2238]`}>
                      {name}
                    </button>
                  );
                  const info = (
                    <Link to={`/info/${h.ticker}`} aria-label={`About ${name}`}
                      className={`flex h-11 w-11 items-center justify-center ${t.muted} hover:text-[#0F2238]`}>
                      <Info size={18} />
                    </Link>
                  );
                  const actions = (
                    <div className="flex gap-2">{market.renderAnalyze(h)}{market.renderSell(h, fetchPortfolio)}</div>
                  );
                  return (
                    <li key={h.ticker} className="border-b border-[#0F2238]/10 last:border-b-0">
                      {/* Wide screens: one row of columns */}
                      <div className={`hidden px-4 py-2 ${cols}`}>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">{chartButton}{info}</div>
                          {h.name && h.name.toLowerCase() !== name.toLowerCase() && <p className={`-mt-1 truncate text-sm ${t.muted}`}>{h.name}</p>}
                          {bought.length > 0 && <p className={`-mt-1 pb-1 text-sm ${t.muted}`}>{boughtText}</p>}
                        </div>
                        <span>{h.shares}</span>
                        <span>{money(h.avgCost)}</span>
                        <span className={h.stale ? t.muted : ""}>{priceText}</span>
                        <span className={h.stale ? t.muted : ""}>{money(h.value)}</span>
                        <span className={`font-semibold ${pnlColor(gain)}`}>
                          {pnlText}{!h.stale && <span className="block text-sm">{pct(gain, cost)}</span>}
                        </span>
                        {actions}
                      </div>
                      {/* Narrow screens: a stacked card */}
                      <div className="space-y-3 p-4 lg:hidden">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-1">{chartButton}{info}</div>
                            {bought.length > 0 && <p className={`-mt-1 text-sm ${t.muted}`}>{boughtText}</p>}
                          </div>
                          <p className={`text-right font-semibold ${pnlColor(gain)}`}>
                            {pnlText}{!h.stale && <span className="block text-sm">{pct(gain, cost)}</span>}
                          </p>
                        </div>
                        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                          {([["Qty", h.shares], ["Avg. cost", money(h.avgCost)], ["Price", priceText], ["Value", money(h.value)]] as const).map(([k, v]) => (
                            <div key={k} className="flex justify-between">
                              <dt className={t.muted}>{k}</dt><dd className="font-medium">{v}</dd>
                            </div>
                          ))}
                        </dl>
                        {actions}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {panelOpen && <div className="fixed inset-0 top-16 z-30 bg-[#0F2238]/40 xl:hidden" onClick={() => setPanelOpen(false)} aria-hidden="true" />}
        {panelOpen && (
          <aside aria-label="Buy stocks"
            className="fixed bottom-0 right-0 top-16 z-40 w-[min(24rem,92vw)] border-l border-[#0F2238] bg-[#E8F0F7] xl:sticky xl:top-24 xl:z-auto xl:h-[calc(100vh-7rem)] xl:w-auto xl:self-start xl:overflow-hidden xl:rounded-lg xl:border">
            <MarketPanel market={market} onClose={() => setPanelOpen(false)} onBought={fetchPortfolio} />
          </aside>
        )}
      </div>

      <Dialog open={chartTicker !== null} onOpenChange={(o) => !o && setChartTicker(null)}>
        <DialogContent className="h-[90vh] w-full max-w-5xl overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className={t.display}>{chartTicker && label(chartTicker)} price chart</DialogTitle>
          </DialogHeader>
          {chartTicker && <market.Chart ticker={chartTicker} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const cols = "lg:grid lg:grid-cols-[minmax(10.5rem,1.5fr)_3rem_1fr_1fr_1.1fr_minmax(10rem,1.5fr)_10.5rem] lg:items-center lg:gap-3";
