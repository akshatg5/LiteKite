import { useState, useEffect } from "react";
import axios from "axios";
import { Loader2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import url from "@/lib/url";
import { t } from "@/lib/theme";
import type { Market } from "@/lib/markets";
import { Input } from "./ui/input";
import { Button } from "./ui/button";

interface Props {
  market: Market;
  onClose: () => void;
  onBought: () => void;
}

const auth = () => ({ headers: { Authorization: localStorage.getItem("token") } });

/** Stock list with search, price lookup and buying. Shared by the US and India portfolio pages. */
export function MarketPanel({ market, onClose, onBought }: Props) {
  const { panel, money, label } = market;
  const [stocks, setStocks] = useState(panel.list);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [shares, setShares] = useState<Record<string, string>>({});
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  useEffect(() => {
    if (!query.trim()) { setStocks(panel.list); setSearching(false); return; }
    let stale = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await axios.get(`${url}${panel.searchPath}?q=${encodeURIComponent(query.trim())}&limit=5`, auth());
        if (!stale) setStocks(res.data.map((x: { name: string; symbol: string }) => ({ name: x.name, ticker: x.symbol })));
      } catch {
        if (!stale) toast({ title: "Search didn't work", description: "Check your connection and try again.", variant: "destructive" });
      } finally {
        if (!stale) setSearching(false);
      }
    }, 300);
    return () => { stale = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // One request per stock at a time; failures are reported in a toast.
  const run = async (ticker: string, failTitle: string, action: () => Promise<void>) => {
    setBusy((p) => ({ ...p, [ticker]: true }));
    try {
      await action();
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.error : undefined;
      toast({ title: failTitle, description: message || "Try again.", variant: "destructive" });
    } finally {
      setBusy((p) => ({ ...p, [ticker]: false }));
    }
  };

  const getPrice = (ticker: string) =>
    run(ticker, "Couldn't get the price", async () => {
      const res = await axios.post(`${url}${panel.quotePath}`, { symbol: panel.symbol(ticker) }, auth());
      setPrices((p) => ({ ...p, [ticker]: res.data.price }));
    });

  const buy = (ticker: string) => {
    const qty = Number(shares[ticker]);
    if (!Number.isInteger(qty) || qty < 1) {
      toast({ title: "Enter a whole number of shares, 1 or more", variant: "destructive" });
      return;
    }
    run(ticker, "Purchase didn't go through", async () => {
      await axios.post(`${url}${panel.buyPath}`, { symbol: panel.symbol(ticker), shares: qty }, auth());
      toast({ title: `Bought ${qty} ${label(ticker)}` });
      setShares((p) => ({ ...p, [ticker]: "" }));
      onBought();
    });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 border-b border-[#0F2238]/15 p-4">
        <div className="flex items-center justify-between">
          <h2 className={`${t.display} text-xl`}>Buy stocks</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close stock list" className="h-11 w-11">
            <X />
          </Button>
        </div>
        <Input type="search" aria-label={panel.searchLabel} placeholder={panel.searchLabel}
          className="h-11 bg-white" value={query} onChange={(e) => setQuery(e.target.value)} />
        <p className={`flex items-center gap-2 text-sm ${t.muted}`} role="status">
          {query.trim() ? "Search results" : panel.listTitle}
          {searching && <Loader2 className="h-4 w-4 animate-spin" aria-label="Searching" />}
        </p>
      </div>
      <ul className="flex-1 overflow-y-auto">
        {stocks.length === 0 && (
          <li className={`p-4 ${t.muted}`}>No stocks match "{query}". Try a company name or ticker.</li>
        )}
        {stocks.map(({ ticker, name }) => (
          <li key={ticker} className="space-y-2 border-b border-[#0F2238]/10 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className={`${t.display} text-base`}>{label(ticker)}</p>
                <p className={`truncate text-sm ${t.muted}`}>{name}</p>
              </div>
              <button onClick={() => getPrice(ticker)} disabled={busy[ticker]}
                className="min-h-11 shrink-0 text-sm font-semibold underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-[#0F2238] disabled:opacity-60">
                {prices[ticker] != null ? money(prices[ticker]) : "Get price"}
              </button>
            </div>
            <div className="flex gap-2">
              <Input type="number" min={1} inputMode="numeric" aria-label={`Shares of ${name}`} placeholder="Shares"
                className="h-11 bg-white" value={shares[ticker] || ""}
                onChange={(e) => setShares((p) => ({ ...p, [ticker]: e.target.value }))} />
              <Button className={`h-11 w-20 ${t.buy}`} disabled={busy[ticker]} onClick={() => buy(ticker)}>
                {busy[ticker] ? <Loader2 className="animate-spin" aria-label="Buying" /> : "Buy"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
