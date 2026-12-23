// Add to index.html <head>:
// <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Public+Sans:wght@400;500;600&display=swap" rel="stylesheet">

export const t = {
  page: "bg-[#E8F0F7] text-[#0F2238] font-['Public_Sans',sans-serif] tabular-nums",
  display: "font-['Bricolage_Grotesque',sans-serif] font-bold",
  muted: "text-[#546A82]",
  primary: "bg-[#FFC83D] text-[#0F2238] hover:bg-[#F2B81F] font-semibold",
  buy: "bg-[#0B7A50] text-white hover:bg-[#096341]",
  sell: "border border-[#C23535] bg-white text-[#C23535] hover:bg-[#C23535] hover:text-white",
};

export const inr = (n: number) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR" });

export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

// Sign is shown as text so profit and loss don't rely on colour alone
export const signed = (n: number, fmt: (n: number) => string = inr) => (n > 0 ? "+" : "") + fmt(n);

export const pct = (n: number, base: number) =>
  base ? `${n > 0 ? "+" : ""}${((n / base) * 100).toFixed(2)}%` : "0.00%";
export const pnlColor = (n: number) =>
  n > 0 ? "text-[#0B7A50]" : n < 0 ? "text-[#C23535]" : "text-[#546A82]";

const day = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** ["Bought 12 Mar 2026"], plus "Added 3 Dec 2026" when more shares were bought on a later day. */
export const boughtLines = (first: string | null, last: string | null): string[] => {
  if (!first) return [];
  const lines = [`Bought ${day(first)}`];
  if (last && new Date(last).toDateString() !== new Date(first).toDateString()) lines.push(`Added ${day(last)}`);
  return lines;
};
