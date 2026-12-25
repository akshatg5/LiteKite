import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Info, Plus, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import url from "@/lib/url";
import { t, signed, pct, pnlColor, boughtLines } from "@/lib/theme";
import { tradeLink, type Holding, type Market } from "@/lib/markets";
import { Button } from "@/components/ui/button";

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
  const { toast } = useToast();
  const navigate = useNavigate();
  const fmt = (n: number) => signed(n, money);

  const fetchPortfolio = async () => {
    setFailed(false);
    try {
      const res = await axios.get(`${url}${market.paths.portfolio}`, {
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
      <div className="mx-auto max-w-[1300px] p-4 md:p-8">
        <div className="min-w-0 space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <h1 className={`${t.display} text-3xl`}>{market.title}</h1>
            <Button asChild className={`${t.primary} h-11 gap-2 px-5`}>
              <Link to={`/markets?m=${market.code}`}><Plus className="h-5 w-5" aria-hidden="true" /> Buy stocks</Link>
            </Button>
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
                  <Button asChild className={`${t.primary} mt-5 h-11 px-5`}><Link to={`/markets?m=${market.code}`}>Buy your first stock</Link></Button>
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
                    <Link to={tradeLink(market.code, h.ticker)} title={`Open ${name} chart and order ticket`}
                      className={`${t.display} flex min-h-11 items-center text-lg underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[#0F2238]`}>
                      {name}
                    </Link>
                  );
                  const info = (
                    <Link to={`/info/${h.ticker}`} aria-label={`About ${name}`}
                      className={`flex h-11 w-11 items-center justify-center ${t.muted} hover:text-[#0F2238]`}>
                      <Info size={18} />
                    </Link>
                  );
                  const actions = (
                    <div className="flex gap-2">
                      {market.renderAnalyze(h)}
                      <Button asChild className={`h-11 px-4 ${t.buy}`}><Link to={tradeLink(market.code, h.ticker, "buy")} aria-label={`Buy more ${name}`}>Buy</Link></Button>
                      <Button asChild className={`h-11 px-4 ${t.sell}`}><Link to={tradeLink(market.code, h.ticker, "sell")} aria-label={`Sell ${name}`}>Sell</Link></Button>
                    </div>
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

      </div>
    </div>
  );
}

const cols = "lg:grid lg:grid-cols-[minmax(10.5rem,1.5fr)_3rem_1fr_1fr_1.1fr_minmax(10rem,1.5fr)_13.5rem] lg:items-center lg:gap-3";
