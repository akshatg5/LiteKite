import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import url from "@/lib/url";
import { t } from "@/lib/theme";
import { markets, tradeLink, type MarketCode } from "@/lib/markets";
import { Button } from "@/components/ui/button";

interface Order { market: MarketCode; type: "BUY" | "SELL"; ticker: string; price: number; shares: number; time: string }

const auth = () => ({ headers: { Authorization: localStorage.getItem("token") } });
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const Segmented = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) => (
  <div role="group" aria-label={label} className="flex rounded-md border border-[#0F2238] bg-white">
    {options.map((o) => (
      <button key={o.value} aria-pressed={value === o.value} onClick={() => onChange(o.value)}
        className={`min-h-11 px-4 text-sm font-semibold first:rounded-l-[5px] last:rounded-r-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] ${value === o.value ? "bg-[#0F2238] text-white" : "text-[#0F2238]"}`}>
        {o.label}
      </button>
    ))}
  </div>
);

export default function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [marketFilter, setMarketFilter] = useState<"ALL" | MarketCode>("ALL");
  const [sideFilter, setSideFilter] = useState<"ALL" | "BUY" | "SELL">("ALL");
  const navigate = useNavigate();

  const load = async () => {
    setFailed(false); setOrders(null);
    try {
      const [us, india] = await Promise.all(
        (["US", "IN"] as const).map((c) => axios.get(`${url}${markets[c].paths.history}`, auth()))
      );
      const tag = (rows: Omit<Order, "market">[], market: MarketCode): Order[] => rows.map((r) => ({ ...r, market }));
      setOrders([...tag(us.data, "US"), ...tag(india.data, "IN")].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()));
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) return navigate("/login");
      setFailed(true);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const shown = useMemo(
    () => (orders ?? []).filter((o) => (marketFilter === "ALL" || o.market === marketFilter) && (sideFilter === "ALL" || o.type === sideFilter)),
    [orders, marketFilter, sideFilter]
  );

  return (
    <div className={`${t.page} min-h-[calc(100vh-4rem)]`}>
      <div className="mx-auto max-w-[1100px] space-y-6 p-4 md:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className={`${t.display} text-3xl`}>Orders</h1>
          <div className="flex flex-wrap gap-2">
            <Segmented label="Market" value={marketFilter} onChange={setMarketFilter}
              options={[{ value: "ALL", label: "All markets" }, { value: "US", label: "US" }, { value: "IN", label: "India" }]} />
            <Segmented label="Side" value={sideFilter} onChange={setSideFilter}
              options={[{ value: "ALL", label: "All" }, { value: "BUY", label: "Buys" }, { value: "SELL", label: "Sells" }]} />
          </div>
        </header>

        {failed ? (
          <div role="alert" className="rounded-lg border border-[#0F2238]/20 bg-white p-8 text-center">
            <p>Your orders didn't load. Check your connection and try again.</p>
            <Button className={`${t.primary} mt-4 h-11 px-5`} onClick={load}>Try again</Button>
          </div>
        ) : !orders ? (
          <p role="status" className={t.muted}>Loading your orders...</p>
        ) : orders.length === 0 ? (
          <div className="rounded-lg border border-[#0F2238]/20 bg-white p-8 text-center">
            <h2 className={`${t.display} text-xl`}>No orders yet</h2>
            <p className={`mt-1 ${t.muted}`}>Orders you place show up here, newest first.</p>
            <Button asChild className={`${t.primary} mt-4 h-11 px-5`}><Link to="/markets">Find a stock to buy</Link></Button>
          </div>
        ) : shown.length === 0 ? (
          <p className={`rounded-lg border border-[#0F2238]/20 bg-white p-8 text-center ${t.muted}`}>No orders match these filters.</p>
        ) : (
          <section aria-label="Order list" className="overflow-hidden rounded-lg border border-[#0F2238]/20 bg-white">
            <div className={`hidden border-b border-[#0F2238]/20 px-4 py-3 text-sm font-semibold ${t.muted} ${cols} md:grid`}>
              <span>Time</span><span>Stock</span><span>Side</span><span className="text-right">Qty</span><span className="text-right">Price</span><span className="text-right">Total</span>
            </div>
            <ul>
              {shown.map((o, i) => {
                const m = markets[o.market];
                const qty = Math.abs(o.shares);
                const total = qty * o.price;
                const buy = o.type === "BUY";
                const side = (
                  <span className={`font-semibold ${buy ? "text-[#0B7A50]" : "text-[#C23535]"}`}>{buy ? "Buy" : "Sell"}</span>
                );
                const stock = (
                  <Link to={tradeLink(o.market, o.ticker)} className="font-semibold underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[#0F2238]">
                    {m.label(o.ticker)}<span className={`ml-2 text-xs font-normal ${t.muted}`}>{o.market === "US" ? "US" : "NSE"}</span>
                  </Link>
                );
                return (
                  <li key={`${o.time}-${o.ticker}-${i}`} className="border-b border-[#0F2238]/10 last:border-b-0">
                    <div className={`hidden px-4 py-3 md:grid ${cols}`}>
                      <span className={`text-sm ${t.muted}`}>{when(o.time)}</span>{stock}{side}
                      <span className="text-right">{qty}</span><span className="text-right">{m.money(o.price)}</span>
                      <span className="text-right font-semibold">{buy ? "−" : "+"}{m.money(total)}</span>
                    </div>
                    <div className="space-y-1 p-4 md:hidden">
                      <div className="flex items-center justify-between"><span className="flex items-center gap-3">{stock}{side}</span>
                        <span className="font-semibold">{buy ? "−" : "+"}{m.money(total)}</span></div>
                      <p className={`text-sm ${t.muted}`}>{qty} × {m.money(o.price)}</p>
                      <p className={`text-sm ${t.muted}`}>{when(o.time)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <p className={`text-sm ${t.muted}`}>Totals show cash out for buys (−) and cash in for sells (+).</p>
      </div>
    </div>
  );
}

const cols = "grid-cols-[1.4fr_1.2fr_.6fr_.6fr_1fr_1.2fr] items-center gap-3";
