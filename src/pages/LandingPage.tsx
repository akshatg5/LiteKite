import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/AuthContext";

/*
  Design tokens
  sky     #E8F0F7  page
  ink     #0F2238  text, ticket outline, closing band
  string  #546A82  secondary text
  kite    #FFC83D  the one accent: primary actions
  gain    #0B7A50  buy / profit
  loss    #C23535  sell / loss

  Type: Bricolage Grotesque (display) + Public Sans (body, tabular figures)
*/

const START_CASH = 100000;
const LOT = 10;
const MAX_POINTS = 48;

const fmt = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const signed = (n: number) => `${n >= 0 ? "+" : "\u2212"}${fmt(Math.abs(n))}`;

const nextPrice = (p: number) =>
  Math.max(20, +(p * (1 + (Math.random() - 0.48) * 0.012)).toFixed(2));

const seedSeries = () => {
  const out = [100];
  while (out.length < 30) out.push(nextPrice(out[out.length - 1]));
  return out;
};

function linePath(points: number[], w: number, h: number, pad: number) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  return points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = pad + (1 - (p - min) / span) * (h - pad * 2);
      return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

const GlobalStyles = () => (
  <style>{`
    @import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Public+Sans:wght@400;500;600&display=swap");
    .lk-root { font-family: "Public Sans", system-ui, sans-serif; font-variant-numeric: tabular-nums; }
    .lk-display { font-family: "Bricolage Grotesque", "Public Sans", system-ui, sans-serif; letter-spacing: -0.02em; }
    .lk-grid {
      background-image:
        linear-gradient(rgba(15,34,56,0.07) 1px, transparent 1px),
        linear-gradient(90deg, rgba(15,34,56,0.07) 1px, transparent 1px);
      background-size: 32px 32px;
      -webkit-mask-image: linear-gradient(to bottom, #000 55%, transparent);
      mask-image: linear-gradient(to bottom, #000 55%, transparent);
    }
    .lk-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: lk-draw 1.6s ease-out 0.2s forwards; }
    @keyframes lk-draw { to { stroke-dashoffset: 0; } }
    @media (prefers-reduced-motion: reduce) {
      .lk-draw { animation: none; stroke-dashoffset: 0; }
    }
  `}</style>
);

const KiteMark = ({ className = "h-7 w-7" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path d="M12 2 20 10 12 18 4 10Z" fill="#FFC83D" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M12 2v16M4 10h16" stroke="currentColor" strokeWidth="1.2" />
    <path d="M12 18c0 2.2 3 2.2 3 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

function TradeTicket() {
  const [prices, setPrices] = useState<number[]>(seedSeries);
  const [open] = useState(() => prices[0]);
  const [cash, setCash] = useState(START_CASH);
  const [shares, setShares] = useState(0);
  const [note, setNote] = useState("Buy or sell 10 shares to see how a position moves.");

  useEffect(() => {
    const id = setInterval(() => {
      setPrices((prev) => [...prev, nextPrice(prev[prev.length - 1])].slice(-MAX_POINTS));
    }, 1200);
    return () => clearInterval(id);
  }, []);

  const price = prices[prices.length - 1];
  const change = ((price - open) / open) * 100;
  const up = price >= open;
  const total = cash + shares * price;
  const pnl = total - START_CASH;
  const canBuy = cash >= price * LOT;
  const canSell = shares >= LOT;

  const buy = () => {
    if (!canBuy) return;
    setCash((c) => c - price * LOT);
    setShares((s) => s + LOT);
    setNote(`Bought ${LOT} shares at ${fmt(price)}.`);
  };
  const sell = () => {
    if (!canSell) return;
    setCash((c) => c + price * LOT);
    setShares((s) => s - LOT);
    setNote(`Sold ${LOT} shares at ${fmt(price)}.`);
  };

  const W = 400;
  const H = 150;
  const d = linePath(prices, W, H, 10);
  const color = up ? "#0B7A50" : "#C23535";

  return (
    <div className="w-full max-w-md rounded-xl border border-[#0F2238] bg-white p-5 shadow-[8px_8px_0_0_#0F2238] sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="lk-display text-lg font-bold">LKT</p>
          <p className="text-sm text-[#546A82]">Demo stock, simulated prices</p>
        </div>
        <div className="text-right">
          <p className="lk-display text-3xl font-extrabold">{fmt(price)}</p>
          <p className="text-sm font-semibold" style={{ color }}>
            {signed(change)}% since open
          </p>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 h-36 w-full"
        role="img"
        aria-label={`Simulated price chart, currently ${fmt(price)}, ${up ? "up" : "down"} since open`}
        preserveAspectRatio="none"
      >
        <path d={`${d} L${W} ${H} L0 ${H} Z`} fill={color} opacity="0.1" />
        <path
          d={d}
          pathLength={1}
          className="lk-draw"
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-[#0F2238]/15 pt-4 text-sm">
        <div>
          <dt className="text-[#546A82]">Virtual cash</dt>
          <dd className="font-semibold">{fmt(cash)}</dd>
        </div>
        <div>
          <dt className="text-[#546A82]">Shares held</dt>
          <dd className="font-semibold">{shares}</dd>
        </div>
        <div>
          <dt className="text-[#546A82]">Profit / loss</dt>
          <dd className="font-semibold" style={{ color: pnl === 0 ? undefined : pnl > 0 ? "#0B7A50" : "#C23535" }}>
            {signed(pnl)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          onClick={buy}
          disabled={!canBuy}
          className="rounded-md bg-[#0B7A50] px-4 py-3 font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2238] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Buy {LOT}
        </button>
        <button
          onClick={sell}
          disabled={!canSell}
          className="rounded-md bg-[#C23535] px-4 py-3 font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2238] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Sell {LOT}
        </button>
      </div>
      <p className="mt-3 min-h-[1.25rem] text-sm text-[#546A82]" aria-live="polite">
        {note}
      </p>
    </div>
  );
}

const features = [
  {
    title: "Trade with virtual cash",
    body: "Place buy and sell orders against a starting balance. Your portfolio tracks every position and shows exactly what you gained or lost.",
  },
  {
    title: "Ask the AI when you're stuck",
    body: "Not sure what a limit order is, or why a position dropped? Ask in plain language and get an answer without leaving the trade.",
  },
  {
    title: "Two markets, open any hour",
    body: "Practice across two capital markets whenever it suits you, not only when a real exchange is open.",
  },
  {
    title: "Learn by making the mistakes here",
    body: "Overbuy, sell too early, hold too long. It costs nothing, and you'll recognise the pattern before real money is involved.",
  },
];

const steps = [
  { title: "Create your account", body: "Sign up with your email or Google. It takes under a minute." },
  { title: "Get your virtual cash", body: "Your practice balance is ready as soon as you're in." },
  { title: "Place your first trade", body: "Pick a stock, choose a quantity, and buy. Then watch what happens." },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  const primary =
    "bg-[#FFC83D] text-[#0F2238] font-semibold hover:bg-[#f5bb26] focus-visible:ring-2 focus-visible:ring-[#0F2238] focus-visible:ring-offset-2";

  return (
    <div className="lk-root min-h-screen bg-[#E8F0F7] text-[#0F2238]">
      <GlobalStyles />

      {/* Hero */}
      <header className="relative overflow-hidden">
        <div className="lk-grid absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-6">
          <nav className="flex items-center justify-between py-6">
            <Link to="/" className="flex items-center gap-2">
              <KiteMark />
              <span className="lk-display text-xl font-extrabold">Litekite</span>
            </Link>
            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <Button asChild className="bg-[#0F2238] text-white hover:bg-[#1b3556]">
                  <Link to="/portfolio">Open portfolio</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="ghost" className="text-[#0F2238] hover:bg-[#0F2238]/10">
                    <Link to="/login">Sign in</Link>
                  </Button>
                  <Button asChild className="bg-[#0F2238] text-white hover:bg-[#1b3556]">
                    <Link to="/register">Get started</Link>
                  </Button>
                </>
              )}
            </div>
          </nav>

          <div className="grid items-center gap-14 pb-24 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
            <div>
              <h1 className="lk-display max-w-xl text-[2.75rem] font-extrabold leading-[1.03] sm:text-6xl lg:text-[4.25rem]">
                Make your first trade without risking real money.
              </h1>
              <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-[#546A82]">
                Litekite is a free mock stock exchange. Start with virtual cash, trade across two
                markets, and ask the built-in AI when something doesn't make sense.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className={primary}>
                  <Link to={isAuthenticated ? "/portfolio" : "/register"}>
                    {isAuthenticated ? "Go to your portfolio" : "Start trading free"}
                  </Link>
                </Button>
              </div>
              {!isAuthenticated && (
                <p className="mt-4 text-sm text-[#546A82]">Free to join. Every balance on Litekite is virtual.</p>
              )}
            </div>

            <div className="flex justify-center lg:justify-end">
              <TradeTicket />
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* Features */}
        <section className="mx-auto grid max-w-6xl gap-14 px-6 py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div>
            <h2 className="lk-display text-3xl font-bold leading-tight sm:text-4xl">
              A practice account with a tutor built in.
            </h2>
            <p className="mt-5 max-w-[46ch] leading-relaxed text-[#546A82]">
              More than 100 people already trade here, placing 500+ orders a day across two markets.
              Everyone starts the same way: a virtual balance and a first order.
            </p>
          </div>
          <ul className="divide-y divide-[#0F2238]/15 border-y border-[#0F2238]/15">
            {features.map((f) => (
              <li key={f.title} className="py-7">
                <h3 className="lk-display text-xl font-bold">{f.title}</h3>
                <p className="mt-2 max-w-[56ch] leading-relaxed text-[#546A82]">{f.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Steps */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <h2 className="lk-display max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
            Three steps from sign-up to your first trade.
          </h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {steps.map((s, i) => (
              <li key={s.title} className="border-t-2 border-[#0F2238] pt-5">
                <span className="lk-display text-5xl font-extrabold text-[#0F2238]/25">{i + 1}</span>
                <h3 className="lk-display mt-3 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 max-w-[34ch] leading-relaxed text-[#546A82]">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Closing call to action, hidden once signed in */}
        {!isAuthenticated && (
        <section className="bg-[#0F2238] text-[#E8F0F7]">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-6 py-20 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="lk-display max-w-xl text-3xl font-bold leading-tight sm:text-4xl">
                Your first trade is waiting. It costs nothing.
              </h2>
              <p className="mt-3 max-w-[46ch] text-[#E8F0F7]/70">
                Create an account, get your virtual cash, and place an order today.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className={`${primary} focus-visible:ring-[#E8F0F7] focus-visible:ring-offset-[#0F2238]`}
              >
                <Link to="/register">Start trading free</Link>
              </Button>
            </div>
          </div>
        </section>
        )}
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-[#546A82]">
        <div className="flex items-center gap-2 text-[#0F2238]">
          <KiteMark className="h-5 w-5" />
          <span className="lk-display font-bold">Litekite</span>
        </div>
        <p>&copy; {new Date().getFullYear()} Litekite. All rights reserved. Simulated trading only.</p>
      </footer>
    </div>
  );
}