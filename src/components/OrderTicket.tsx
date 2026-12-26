import { useState } from "react";
import axios from "axios";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import url from "@/lib/url";
import { t, pnlColor, signed } from "@/lib/theme";
import type { Market, Side } from "@/lib/markets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Props {
  market: Market;
  ticker: string;
  side: Side;
  /** Omit to lock the ticket to one side and hide the Buy/Sell tabs (used inside the sell dialog). */
  onSide?: (s: Side) => void;
  /** What the shares cost on average. Lets a sell show the profit or loss on this order. */
  avgCost?: number;
  /** Drops the card chrome when the ticket sits inside a dialog. */
  bare?: boolean;
  /** Latest price, or null while it loads or if it failed. The server sets the real fill price. */
  price: number | null;
  cash: number | null;
  held: number;
  onFilled: () => void;
}

export function OrderTicket({ market, ticker, side, onSide, avgCost, bare, price, cash, held, onFilled }: Props) {
  const [qty, setQty] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const { money } = market;
  const name = market.label(ticker);

  const n = Number(qty);
  const valid = qty !== "" && Number.isInteger(n) && n >= 1;
  const total = valid && price ? n * price : null;
  const needsMore = side === "buy" && total != null && cash != null && total > cash;
  const tooMany = side === "sell" && valid && n > held;

  let hint = "";
  if (qty !== "" && !valid) hint = "Enter a whole number of shares, 1 or more.";
  else if (needsMore) hint = `You need ${money(total! - (cash ?? 0))} more cash for this order.`;
  else if (side === "sell" && held === 0) hint = `You don't own any ${name}.`;
  else if (tooMany) hint = `You only own ${held} ${held === 1 ? "share" : "shares"} of ${name}.`;

  const canSubmit = !busy && valid && price != null && !needsMore && !tooMany;
  const maxBuy = price && cash != null ? Math.floor(cash / price) : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    try {
      const res = await axios.post(`${url}${market.paths[side]}`, { symbol: market.symbol(ticker), shares: n }, {
        headers: { Authorization: localStorage.getItem("token") },
      });
      // The server reports the real fill, which can differ slightly from the price on screen.
      const fill = Number(res.data?.price) || price;
      const paid = Number(res.data?.total) || (fill ? fill * n : null);
      const word = n === 1 ? "share" : "shares";
      toast({
        variant: side,
        title: `${side === "buy" ? "Bought" : "Sold"} ${n} ${word} of ${name}`,
        description: paid != null && fill != null
          ? `${side === "buy" ? "Paid" : "Received"} ${money(paid)} at ${money(fill)} a share.`
          : "Your order went through.",
      });
      setQty("");
      onFilled();
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.error : undefined;
      toast({ title: `Order didn't go through`, description: message || "Try again in a moment.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={bare ? "" : "rounded-xl border border-[#0F2238] bg-white p-5 shadow-[6px_6px_0_0_#0F2238]"} aria-label={`Order ticket for ${name}`}>
      {onSide && <div role="tablist" aria-label="Order side" className="grid grid-cols-2 gap-1 rounded-lg bg-[#E8F0F7] p-1">
        {(["buy", "sell"] as const).map((s) => (
          <button key={s} type="button" role="tab" aria-selected={side === s} onClick={() => onSide(s)}
            className={`min-h-11 rounded-md font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] ${
              side === s ? (s === "buy" ? "bg-[#0B7A50] text-white" : "bg-[#C23535] text-white") : "text-[#0F2238] hover:bg-white"}`}>
            {s === "buy" ? "Buy" : "Sell"}
          </button>
        ))}
      </div>}

      <div className={`${onSide ? "mt-5" : ""} space-y-1.5`}>
        <label htmlFor="qty" className="block text-sm font-semibold">Quantity</label>
        <div className="flex gap-2">
          <Input id="qty" type="number" min={1} step={1} inputMode="numeric" placeholder="0" value={qty}
            onChange={(e) => setQty(e.target.value)} aria-describedby="ticket-hint"
            className="h-11 rounded-md border-[#0F2238]/40 bg-white text-base shadow-none focus-visible:ring-2 focus-visible:ring-[#0F2238]" />
          <Button type="button" variant="outline" className="h-11 border-[#0F2238] bg-white px-4 font-semibold text-[#0F2238]"
            onClick={() => setQty(String(side === "sell" ? held : maxBuy))} disabled={side === "sell" ? held < 1 : maxBuy < 1}>
            {side === "sell" ? "All" : "Max"}
          </Button>
        </div>
      </div>

      <dl className="mt-5 space-y-2 text-sm">
        <div className="flex justify-between"><dt className={t.muted}>Market price</dt><dd className="font-semibold">{price != null ? money(price) : "Loading..."}</dd></div>
        <div className="flex justify-between border-t border-dashed border-[#0F2238]/40 pt-2">
          <dt className="font-semibold">{side === "buy" ? "Estimated cost" : "Estimated proceeds"}</dt>
          <dd className={`${t.display} text-lg`}>{total != null ? money(total) : "—"}</dd>
        </div>
        {side === "sell" && avgCost != null && valid && price != null && !tooMany && (
          <div className="flex justify-between">
            <dt className={t.muted}>Profit on this sale</dt>
            <dd className={`font-semibold ${pnlColor((price - avgCost) * n)}`}>{signed((price - avgCost) * n, money)}</dd>
          </div>
        )}
        <div className="flex justify-between"><dt className={t.muted}>Cash available</dt><dd>{cash != null ? money(cash) : "—"}</dd></div>
        <div className="flex justify-between"><dt className={t.muted}>You own</dt><dd>{held} {held === 1 ? "share" : "shares"}</dd></div>
      </dl>

      <p id="ticket-hint" role={hint ? "alert" : undefined} className="mt-3 min-h-5 text-sm text-[#C23535]">{hint}</p>

      <Button type="submit" disabled={!canSubmit}
        className={`mt-2 h-12 w-full text-base font-semibold disabled:opacity-50 ${side === "buy" ? t.buy : "bg-[#C23535] text-white hover:bg-[#A52C2C]"}`}>
        {busy ? <Loader2 className="animate-spin" aria-label="Placing order" /> : valid ? `${side === "buy" ? "Buy" : "Sell"} ${n} ${name}` : `${side === "buy" ? "Buy" : "Sell"} ${name}`}
      </Button>
      <p className={`mt-3 text-xs ${t.muted}`}>Fills immediately at the latest price. This is practice money, so nothing here is real.</p>
    </form>
  );
}
