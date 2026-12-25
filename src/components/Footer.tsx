import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Coffee } from "lucide-react";
import { useAuth } from "@/AuthContext";
import { KiteMark } from "@/components/KiteMark";
import { t } from "@/lib/theme";

const linkClass =
  "flex min-h-11 items-center gap-1 text-[15px] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] md:min-h-9";

const Column = ({ title, children }: { title: string; children: ReactNode }) => (
  <nav aria-label={title}>
    <h2 className={`${t.display} text-sm font-bold uppercase tracking-wider text-[#546A82]`}>{title}</h2>
    <ul className="mt-2">{children}</ul>
  </nav>
);

const Internal = ({ to, children }: { to: string; children: ReactNode }) => (
  <li><Link to={to} className={linkClass}>{children}</Link></li>
);

const External = ({ href, children }: { href: string; children: ReactNode }) => (
  <li>
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {children}<ArrowUpRight className="h-4 w-4 shrink-0" aria-label="Opens in a new tab" />
    </a>
  </li>
);

const Footer = () => {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();

  if (pathname === "/") return null; // the landing page has its own footer

  return (
    <footer className={`mt-16 border-t border-[#0F2238] ${t.page}`}>
      <div className="mx-auto max-w-[1300px] px-4 py-10 md:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238]">
              <KiteMark />
              <span className={`${t.display} text-xl font-extrabold`}>LiteKite</span>
            </Link>
            <p className="mt-3">
              A starting point for people who have never invested. Practise with virtual cash on US and Indian
              stocks, make your mistakes here, and learn what a portfolio does before real money is involved.
            </p>

            <div className="mt-5 rounded-lg border border-dashed border-[#0F2238] bg-white p-4">
              <p className={`${t.display} flex items-center gap-2 text-lg`}>
                <Coffee className="h-5 w-5" aria-hidden="true" /> Keep LiteKite free
              </p>
              <p className={`mt-1 text-sm ${t.muted}`}>No ads and no paywall. If it helped you get started, chip in what feels right.</p>
              <a href="https://www.buymeacoffee.com/akshatg5" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block">
                <img
                  src="https://cdn.buymeacoffee.com/buttons/v2/arial-yellow.png"
                  alt="Buy Me A Coffee"
                  style={{ height: "60px", width: "217px" }}
                />
              </a>
            </div>
          </div>

          <Column title="Explore">
            {isAuthenticated ? (
              <>
                <Internal to="/portfolio">US portfolio</Internal>
                <Internal to="/portfolioindia">India portfolio</Internal>
                <Internal to="/markets">Markets</Internal>
                <Internal to="/orders">Orders</Internal>
                <Internal to="/account">Account</Internal>
              </>
            ) : (
              <>
                <Internal to="/">Home</Internal>
                <Internal to="/register">Create an account</Internal>
                <Internal to="/login">Sign in</Internal>
              </>
            )}
          </Column>

          <Column title="Learn the basics">
            <External href="https://www.investor.gov/introduction-investing">Intro to investing (US SEC)</External>
            <External href="https://investor.sebi.gov.in/">SEBI investor education (India)</External>
            <External href="https://www.nseindia.com/">NSE India</External>
            <External href="https://www.nyse.com/">NYSE</External>
            <External href="https://zerodha.com/varsity/">Zerodha Varsity</External>
          </Column>

          <Column title="Data sources">
            <External href="https://finnhub.io/">Finnhub: US prices, news</External>
            <External href="https://polygon.io/">Polygon.io: US charts</External>
            <External href="https://finance.yahoo.com/">Yahoo Finance: India, financials</External>
            <External href="https://ai.google.dev/">Google Gemini: AI analysis</External>
          </Column>
        </div>

        <div className="mt-10 space-y-2 border-t border-[#0F2238]/20 pt-6 text-sm text-[#546A82]">
          <p>
            LiteKite is a simulator. All money is virtual and no real trades are placed. Prices can be delayed or
            unavailable, so they won't match a live market.
          </p>
          <p>
            Nothing here, including AI-generated analysis and projections, is investment, tax or legal advice.
            Speak to a SEBI-registered or SEC-registered adviser before investing real money. LiteKite is independent
            and isn't affiliated with any exchange, broker or company shown.
          </p>
          <p className="pt-2">
            © {new Date().getFullYear()} LiteKite. Built by{" "}
            <a href="https://akshatgirdhar.com" target="_blank" rel="noopener noreferrer"
              className="font-semibold text-[#0F2238] underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-[#0F2238]">
              Akshat Girdhar
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
