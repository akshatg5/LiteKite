import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, ExternalLink } from "lucide-react";
import url from "@/lib/url";
import { t } from "@/lib/theme";
import { Button } from "@/components/ui/button";

interface Line { label: string; value: number; unit: string }
type Statement = Record<string, Line>;
interface Fundamentals {
  company_name: string;
  financials: { balance_sheet: Statement; income_statement: Statement; cash_flow_statement: Statement; comprehensive_income: Statement };
}
interface NewsItem { headline: string; source: string; datetime: number; summary: string; url: string }

const auth = () => ({ headers: { Authorization: localStorage.getItem("token") } });

const formatLine = ({ value, unit }: Line) =>
  /^[A-Z]{3}$/.test(unit)
    ? new Intl.NumberFormat(unit === "INR" ? "en-IN" : "en-US", { style: "currency", currency: unit, maximumFractionDigits: 0 }).format(value)
    : value.toLocaleString(undefined, { maximumFractionDigits: 2 });

const SECTIONS = [
  ["balance_sheet", "Balance sheet"], ["income_statement", "Income statement"], ["cash_flow_statement", "Cash flow"],
] as const;

export default function Info() {
  const { stock = "" } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"financials" | "news">("financials");
  const [data, setData] = useState<Fundamentals | null>(null);
  const [news, setNews] = useState<NewsItem[] | null>(null);
  const [dataError, setDataError] = useState("");
  const [newsError, setNewsError] = useState("");

  const load = () => {
    setData(null); setNews(null); setDataError(""); setNewsError("");
    axios.get(`${url}/fundamentals/${stock}`, auth()).then((r) => setData(r.data))
      .catch((e) => setDataError((axios.isAxiosError(e) && e.response?.data?.error) || "The financials didn't load."));
    axios.get(`${url}/news/${stock}`, auth()).then((r) => setNews(r.data))
      .catch((e) => setNewsError((axios.isAxiosError(e) && e.response?.data?.error) || "The news didn't load."));
  };
  useEffect(load, [stock]);

  return (
    <div className={`${t.page} min-h-[calc(100vh-4rem)]`}>
      <div className="mx-auto max-w-[1100px] space-y-6 p-4 md:p-8">
        <div>
          <Button variant="ghost" onClick={() => navigate(-1)} className="-ml-3 h-11 font-semibold">
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />Back
          </Button>
          <h1 className={`${t.display} text-3xl`}>{data?.company_name ?? stock.toUpperCase()}</h1>
          {data && <p className={t.muted}>{stock.toUpperCase()}. Latest annual statements.</p>}
        </div>

        <div role="tablist" aria-label="Company information" className="inline-flex rounded-md border border-[#0F2238] bg-white">
          {([["financials", "Financials"], ["news", "News"]] as const).map(([v, label]) => (
            <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
              className={`min-h-11 px-5 font-semibold first:rounded-l-[5px] last:rounded-r-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] ${tab === v ? "bg-[#0F2238] text-white" : "text-[#0F2238]"}`}>
              {label}
            </button>
          ))}
        </div>

        {tab === "financials" && (
          dataError ? (
            <div role="alert" className="rounded-lg border border-[#0F2238]/20 bg-white p-8 text-center">
              <p>{dataError}</p>
              <Button className={`${t.primary} mt-4 h-11 px-5`} onClick={load}>Try again</Button>
            </div>
          ) : !data ? <p role="status" className={t.muted}>Loading financials...</p> : (
            <div className="grid gap-4 lg:grid-cols-3">
              {SECTIONS.map(([key, title]) => {
                const rows = Object.values(data.financials[key] ?? {});
                if (!rows.length) return null;
                return (
                  <section key={key} aria-label={title} className="rounded-lg border border-[#0F2238]/20 bg-white">
                    <h2 className={`${t.display} border-b border-[#0F2238]/20 p-4 text-lg`}>{title}</h2>
                    <dl className="max-h-[28rem] divide-y divide-[#0F2238]/10 overflow-y-auto">
                      {rows.map((r) => (
                        <div key={r.label} className="flex justify-between gap-4 px-4 py-2 text-sm">
                          <dt className={t.muted}>{r.label}</dt><dd className="shrink-0 font-semibold">{formatLine(r)}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                );
              })}
            </div>
          )
        )}

        {tab === "news" && (
          newsError ? (
            <div role="alert" className="rounded-lg border border-[#0F2238]/20 bg-white p-8 text-center">
              <p>{newsError}</p>
              <Button className={`${t.primary} mt-4 h-11 px-5`} onClick={load}>Try again</Button>
            </div>
          ) : !news ? <p role="status" className={t.muted}>Loading news...</p>
          : news.length === 0 ? <p className={`rounded-lg border border-[#0F2238]/20 bg-white p-8 text-center ${t.muted}`}>No news about {stock.toUpperCase()} in the last 30 days.</p>
          : (
            <ul className="overflow-hidden rounded-lg border border-[#0F2238]/20 bg-white">
              {news.map((n) => (
                <li key={n.url} className="border-b border-[#0F2238]/10 last:border-b-0">
                  <a href={n.url} target="_blank" rel="noopener noreferrer"
                    className="block p-4 hover:bg-[#E8F0F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F2238]">
                    <h2 className="flex items-start justify-between gap-3 font-semibold">
                      {n.headline}<ExternalLink className="mt-1 h-4 w-4 shrink-0" aria-label="Opens in a new tab" />
                    </h2>
                    <p className={`text-sm ${t.muted}`}>{n.source}, {new Date(n.datetime * 1000).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</p>
                    {n.summary && <p className="mt-2 line-clamp-3 max-w-prose">{n.summary}</p>}
                  </a>
                </li>
              ))}
            </ul>
          )
        )}

        <p className={`text-sm ${t.muted}`}>Financial statements come from Yahoo Finance and news from Finnhub. Neither is financial advice.</p>
      </div>
    </div>
  );
}
