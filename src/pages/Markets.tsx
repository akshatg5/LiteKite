import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { FileText } from "lucide-react";
import url from "@/lib/url";
import { t, signed, pct, pnlColor } from "@/lib/theme";
import { markets, type MarketCode, type Side } from "@/lib/markets";
import { PriceChart } from "@/components/PriceChart";
import { OrderTicket } from "@/components/OrderTicket";
import { SymbolSearch } from "@/components/SymbolSearch";
import { Button } from "@/components/ui/button";

interface Quote { price: number; date?: string }
const auth = () => ({ headers: { Authorization: localStorage.getItem("token") } });

export default function Markets() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const param = params.get("m") ?? localStorage.getItem("lk-home-market");
  const code: MarketCode = param === "IN" ? "IN" : "US";
  const market = markets[code];
  const ticker = params.get("s");
  const side: Side = params.get("side") === "sell" ? "sell" : "buy";

  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [account, setAccount] = useState<{ cash: number; stocks: unknown[] } | null>(null);

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v === null ? p.delete(k) : p.set(k, v)));
    setParams(p, { replace: true });
  };

  const loadQuote = useCallback(async () => {
    if (!ticker) return;
    setQuote(null); setQuoteError("");
    try {
      const res = await axios.post(`${url}${market.paths.quote}`, { symbol: market.symbol(ticker) });
      setQuote({ price: Number(res.data.price), date: res.data.date });
    } catch (error) {
      setQuoteError((axios.isAxiosError(error) && error.response?.data?.error) || "The price didn't load.");
    }
  }, [ticker, market]);

  const loadAccount = useCallback(async () => {
    try {
      const res = await axios.get(`${url}${market.paths.portfolio}`, auth());
      setAccount(res.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) navigate("/login");
    }
  }, [market, navigate]);

  useEffect(() => { loadQuote(); }, [loadQuote]);
  useEffect(() => { setAccount(null); loadAccount(); }, [loadAccount]);

  const holding = ticker && account
    ? account.stocks.map(market.toHolding).find((h) => market.label(h.ticker) === market.label(ticker))
    : undefined;
  const name = ticker ? market.popular.find((s) => market.label(s.ticker) === market.label(ticker))?.name : undefined;
  const gain = holding && !holding.stale && quote ? (quote.price - holding.avgCost) * holding.shares : null;

  return (
    <div className={`${t.page} min-h-[calc(100vh-4rem)]`}>
      <div className="mx-auto max-w-[1500px] space-y-6 p-4 md:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className={`${t.display} text-3xl`}>Markets</h1>
          <div role="tablist" aria-label="Market" className="flex rounded-md border border-[#0F2238] bg-white">
            {(Object.keys(markets) as MarketCode[]).map((c) => (
              <button key={c} role="tab" aria-selected={code === c} onClick={() => update({ m: c, s: null, side: null })}
                className={`min-h-11 px-5 font-semibold first:rounded-l-[5px] last:rounded-r-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] ${code === c ? "bg-[#0F2238] text-white" : "text-[#0F2238]"}`}>
                {c === "US" ? "US stocks" : "India stocks"}
              </button>
            ))}
          </div>
        </header>

        <SymbolSearch market={market} onPick={(tk) => update({ s: market.label(tk), side: null })} />

        {!ticker ? (
          <section aria-label="Popular stocks">
            <h2 className={`${t.display} mb-3 text-xl`}>{code === "US" ? "Popular US stocks" : "Nifty 50"}</h2>
            <ul className="grid gap-px overflow-hidden rounded-lg border border-[#0F2238]/20 bg-[#0F2238]/10 sm:grid-cols-2 lg:grid-cols-3">
              {market.popular.slice(0, 18).map((s) => (
                <li key={s.ticker} className="bg-white">
                  <button onClick={() => update({ s: market.label(s.ticker) })}
                    className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-[#E8F0F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F2238]">
                    <span className={`${t.display} w-24 shrink-0`}>{market.label(s.ticker)}</span>
                    <span className={`truncate ${t.muted}`}>{s.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="min-w-0 space-y-6">
              <section className="rounded-xl border border-[#0F2238]/20 bg-white p-5 md:p-6" aria-label="Quote">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className={`${t.display} text-3xl`}>{market.label(ticker)}</h2>
                    {name && <p className={t.muted}>{name}</p>}
                  </div>
                  <div className="text-right">
                    {quote ? (
                      <>
                        <p className={`${t.display} text-3xl`}>{market.money(quote.price)}</p>
                        <p className={`text-sm ${t.muted}`}>{quote.date ? `Last close, ${new Date(quote.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}` : "Latest price"}</p>
                      </>
                    ) : quoteError ? (
                      <div role="alert" className="max-w-xs text-sm">
                        <p className="text-[#C23535]">{quoteError}</p>
                        <button onClick={loadQuote} className="min-h-11 font-semibold underline underline-offset-4">Try again</button>
                      </div>
                    ) : (
                      <p role="status" className={t.muted}>Loading price...</p>
                    )}
                  </div>
                </div>
                <p className="mt-4 text-sm">
                  {holding ? (
                    <>
                      You own {holding.shares} {holding.shares === 1 ? "share" : "shares"} at an average of {market.money(holding.avgCost)}.{" "}
                      {gain != null && (
                        <span className={`font-semibold ${pnlColor(gain)}`}>
                          {signed(gain, market.money)} ({pct(gain, holding.avgCost * holding.shares)}) so far
                        </span>
                      )}
                    </>
                  ) : (
                    <span className={t.muted}>{account ? "You don't own this stock yet." : ""}</span>
                  )}
                </p>
              </section>

              <section className="rounded-xl border border-[#0F2238]/20 bg-white p-5 md:p-6" aria-label="Price chart">
                <PriceChart market={market} ticker={ticker} />
              </section>

              <Button asChild variant="outline" className="h-11 border-[#0F2238] bg-white font-semibold text-[#0F2238] hover:bg-[#0F2238] hover:text-white">
                <Link to={`/info/${market.symbol(ticker)}`}><FileText className="mr-2 h-4 w-4" aria-hidden="true" />Financials and news for {market.label(ticker)}</Link>
              </Button>
            </div>

            <div className="xl:sticky xl:top-6 xl:self-start">
              <OrderTicket market={market} ticker={ticker} side={side} onSide={(s) => update({ side: s })}
                price={quote?.price ?? null} cash={account?.cash ?? null} held={holding?.shares ?? 0}
                onFilled={() => { loadAccount(); }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
