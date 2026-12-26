import { useEffect, useState } from "react";
import axios from "axios";
import url from "@/lib/url";
import { t } from "@/lib/theme";
import type { Holding, Market } from "@/lib/markets";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { OrderTicket } from "@/components/OrderTicket";

/** Sell button for a portfolio row. Opens the order ticket in place, so there is no trip to the Markets page. */
export function SellDialog({ market, holding, cash, onSold }: { market: Market; holding: Holding; cash: number; onSold: () => void }) {
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState<number | null>(null);
  const [priceFailed, setPriceFailed] = useState(false);
  const name = market.label(holding.ticker);

  // Fetch a fresh price each time the dialog opens, so the estimate isn't based on the page-load price.
  useEffect(() => {
    if (!open) return;
    let stale = false;
    setPrice(null); setPriceFailed(false);
    axios.post(`${url}${market.paths.quote}`, { symbol: market.symbol(holding.ticker) })
      .then((res) => { if (!stale) setPrice(Number(res.data.price)); })
      .catch(() => { if (!stale) setPriceFailed(true); });
    return () => { stale = true; };
  }, [open, market, holding.ticker]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button aria-label={`Sell ${name}`} className={`h-11 px-4 ${t.sell}`}>Sell</Button>
      </DialogTrigger>
      <DialogContent className={`${t.page} w-[calc(100vw-1.5rem)] max-w-md gap-0 rounded-lg border border-[#0F2238] p-0 shadow-[6px_6px_0_0_#0F2238] sm:rounded-lg`}>
        <div className="border-b border-[#0F2238]/20 px-5 pb-4 pt-5 pr-14">
          <DialogTitle className={`${t.display} text-2xl leading-tight`}>Sell {name}</DialogTitle>
          <DialogDescription className={`mt-1 ${t.muted}`}>
            You own {holding.shares} {holding.shares === 1 ? "share" : "shares"} at an average of {market.money(holding.avgCost)}.
          </DialogDescription>
        </div>
        <div className="px-5 py-5">
          {priceFailed && (
            <p role="alert" className="mb-3 rounded-md border border-[#C23535] bg-white p-3 text-sm text-[#C23535]">
              The latest price didn't load, so you can't sell right now. Close this and try again in a minute.
            </p>
          )}
          <OrderTicket bare market={market} ticker={holding.ticker} side="sell" price={price}
            cash={cash} held={holding.shares} avgCost={holding.avgCost}
            onFilled={() => { setOpen(false); onSold(); }} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
