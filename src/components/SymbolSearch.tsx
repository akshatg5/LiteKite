import { useEffect, useState } from "react";
import axios from "axios";
import { Loader2 } from "lucide-react";
import url from "@/lib/url";
import { t } from "@/lib/theme";
import type { Market } from "@/lib/markets";
import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

/** Search box with a keyboard-friendly result list. Shows popular stocks until you type. */
export function SymbolSearch({ market, onPick }: { market: Market; onPick: (ticker: string) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState(market.popular);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!query.trim()) { setResults(market.popular); setBusy(false); return; }
    let stale = false;
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const res = await axios.get(`${url}${market.paths.search}?q=${encodeURIComponent(query.trim())}&limit=8`, {
          headers: { Authorization: localStorage.getItem("token") },
        });
        if (!stale) setResults((Array.isArray(res.data) ? res.data : []).map((x: { name: string; symbol: string }) => ({ name: x.name, ticker: x.symbol })));
      } catch {
        if (!stale) setFailed(true);
      } finally {
        if (!stale) setBusy(false);
      }
    }, 250);
    return () => { stale = true; clearTimeout(timer); };
  }, [query, market]);

  const pick = (ticker: string) => { setQuery(""); setOpen(false); onPick(ticker); };

  return (
    <div className="relative" onFocus={() => setOpen(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <Command shouldFilter={false} className="overflow-visible rounded-lg border border-[#0F2238] bg-white">
        <CommandInput value={query} onValueChange={setQuery} placeholder={market.searchLabel} aria-label={market.searchLabel}
          className="h-12 text-base" />
        {busy && <Loader2 className="absolute right-3 top-3.5 h-5 w-5 animate-spin" aria-label="Searching" />}
        {/* Always mounted, only hidden: cmdk reads this list on every change and throws if it is gone. */}
        {(
          <CommandList onMouseDown={(e) => e.preventDefault()} hidden={!open}
            className={`absolute left-0 right-0 top-full z-30 mt-1 max-h-80 rounded-lg border border-[#0F2238] bg-white shadow-[4px_4px_0_0_#0F2238] ${open ? "" : "hidden"}`}>
            {failed && <p role="alert" className="p-4 text-sm text-[#C23535]">Search didn't work. Check your connection and try again.</p>}
            {!failed && !query.trim() && <p className={`px-4 pt-3 text-sm ${t.muted}`}>Popular stocks</p>}
            {!failed && !busy && query.trim() && results.length === 0 && (
              <div role="status" className="p-4">
                <p className="font-semibold">We don't have that stock saved in our database.</p>
                <p className={`mt-1 text-sm ${t.muted}`}>
                  LiteKite is a mock stock exchange, so we only list a selection of stocks, not every one on the market.
                </p>
              </div>
            )}
            {results.map(({ ticker, name }) => (
              <CommandItem key={ticker} value={ticker} onSelect={() => pick(ticker)} className="min-h-12 cursor-pointer gap-3 px-4">
                <span className={`${t.display} w-24 shrink-0`}>{market.label(ticker)}</span>
                <span className={`truncate ${t.muted}`}>{name}</span>
              </CommandItem>
            ))}
          </CommandList>
        )}
      </Command>
    </div>
  );
}
