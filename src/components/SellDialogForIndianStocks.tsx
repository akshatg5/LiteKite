import { useState, type FormEvent } from "react";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";
import url from "@/lib/url";
import { t } from "@/lib/theme";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface Props {
  stock: string;
  totalShares: number;
  onComplete: () => void;
}

export default function SellDialogForIndianStocks({ stock, totalShares, onComplete }: Props) {
  const [shares, setShares] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const name = stock.split(".")[0];
  const qty = Number(shares);
  const valid = Number.isInteger(qty) && qty > 0 && qty <= totalShares;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setLoading(true);
    try {
      const res = await axios.post(
        `${url}/sellindianstock`,
        { symbol: name, shares: qty },
        { headers: { Authorization: localStorage.getItem("token") } }
      );
      toast({ title: `Sold ${qty} ${name}`, description: res.data.message });
      setShares("");
      setOpen(false);
      onComplete();
    } catch (error: any) {
      const data = error.response?.data;
      toast({
        title: `Couldn't sell ${name}`,
        description: data?.error || data?.message || "Check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button aria-label={`Sell ${stock}`} className={`h-11 ${t.sell}`}>Sell</Button>
      </DialogTrigger>
      <DialogContent className={`sm:max-w-[400px] bg-white ${t.page.replace("bg-[#E8F0F7]", "")}`}>
        <DialogHeader>
          <DialogTitle className={t.display}>Sell {name}</DialogTitle>
          <DialogDescription className={t.muted}>You hold {totalShares} shares.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor={`sell-${name}`} className="text-sm font-medium">Shares to sell</label>
          <div className="flex gap-2">
            <Input id={`sell-${name}`} type="number" inputMode="numeric" min={1} max={totalShares}
              value={shares} onChange={(e) => setShares(e.target.value)} />
            <Button type="button" variant="outline" onClick={() => setShares(String(totalShares))}>All</Button>
          </div>
          {shares && !valid && (
            <p className="text-sm text-[#C23535]">Enter a whole number from 1 to {totalShares}.</p>
          )}
          <Button type="submit" disabled={!valid || loading} className="w-full bg-[#C23535] text-white hover:bg-[#A52C2C]">
            {loading ? "Selling..." : "Sell shares"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}