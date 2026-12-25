import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "@/AuthContext";
import { useToast } from "@/hooks/use-toast";
import url from "@/lib/url";
import { t } from "@/lib/theme";
import { usMarket, indiaMarket, type Market } from "@/lib/markets";
import { Button } from "@/components/ui/button";

interface Profile { username: string; nationality: "USA" | "India" | null; cash: number; indiancash: number }

const auth = () => ({ headers: { Authorization: localStorage.getItem("token") } });
const TOP_UPS = [1000, 5000, 10000];
const HOME_MARKET_KEY = "lk-home-market";

function Funds({ market, balance, field, onAdded }: { market: Market; balance: number; field: "cash" | "indiancash"; onAdded: () => void }) {
  const [busy, setBusy] = useState<number | null>(null);
  const { toast } = useToast();
  const add = async (amount: number) => {
    setBusy(amount);
    try {
      await axios.post(`${url}/editbalances`, { [field]: amount }, auth());
      toast({ title: `Added ${market.money(amount)} of practice money` });
      onAdded();
    } catch {
      toast({ title: "Couldn't add the money", description: "Try again in a moment.", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="rounded-lg border border-[#0F2238]/20 bg-white p-5">
      <h3 className={`text-sm font-semibold ${t.muted}`}>{market.code === "US" ? "US cash" : "India cash"}</h3>
      <p className={`${t.display} mt-1 text-3xl`}>{market.money(balance)}</p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={`Add ${market.code === "US" ? "US" : "India"} practice money`}>
        {TOP_UPS.map((n) => (
          <Button key={n} variant="outline" disabled={busy !== null} onClick={() => add(n)}
            className="h-11 border-[#0F2238] bg-white font-semibold text-[#0F2238] hover:bg-[#0F2238] hover:text-white">
            {busy === n ? "Adding..." : `Add ${market.money(n)}`}
          </Button>
        ))}
      </div>
    </div>
  );
}

export default function Account() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  const [savingHome, setSavingHome] = useState(false);
  const { logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await axios.get<Profile>(`${url}/profile`, auth());
      setProfile(res.data);
      if (res.data.nationality) localStorage.setItem(HOME_MARKET_KEY, res.data.nationality === "India" ? "IN" : "US");
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) return navigate("/login");
      setFailed(true);
    }
  }, [navigate]);
  useEffect(() => { load(); }, [load]);

  const setHome = async (nation: "USA" | "India") => {
    setSavingHome(true);
    try {
      await axios.post(`${url}/selectnation`, { nation }, auth());
      await load();
    } catch {
      toast({ title: "Couldn't save your home market", variant: "destructive" });
    } finally {
      setSavingHome(false);
    }
  };

  if (failed) {
    return (
      <div className={`${t.page} flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-3 p-6 text-center`}>
        <p role="alert">Your account didn't load. Check your connection and try again.</p>
        <Button className={`${t.primary} h-11 px-5`} onClick={load}>Try again</Button>
      </div>
    );
  }
  if (!profile) return <div className={`${t.page} flex min-h-[calc(100vh-4rem)] items-center justify-center`} role="status">Loading your account...</div>;

  return (
    <div className={`${t.page} min-h-[calc(100vh-4rem)]`}>
      <div className="mx-auto max-w-[900px] space-y-8 p-4 md:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className={`${t.display} text-3xl`}>Account</h1>
            <p className={t.muted}>Signed in as <span className="font-semibold text-[#0F2238]">{profile.username}</span></p>
          </div>
          <Button variant="outline" onClick={() => { logout(); navigate("/"); }}
            className="h-11 border-[#0F2238] bg-white font-semibold text-[#0F2238] hover:bg-[#0F2238] hover:text-white">Log out</Button>
        </header>

        <section aria-labelledby="funds-h" className="space-y-3">
          <div>
            <h2 id="funds-h" className={`${t.display} text-xl`}>Practice money</h2>
            <p className={t.muted}>Each market has its own cash. Nothing here is real money.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Funds market={usMarket} balance={profile.cash} field="cash" onAdded={load} />
            <Funds market={indiaMarket} balance={profile.indiancash} field="indiancash" onAdded={load} />
          </div>
        </section>

        <section aria-labelledby="home-h" className="space-y-3">
          <div>
            <h2 id="home-h" className={`${t.display} text-xl`}>Home market</h2>
            <p className={t.muted}>The Markets page opens on this market.</p>
          </div>
          <div role="group" aria-label="Home market" className="inline-flex rounded-md border border-[#0F2238] bg-white">
            {([["USA", "US stocks"], ["India", "India stocks"]] as const).map(([value, label]) => (
              <button key={value} aria-pressed={profile.nationality === value} disabled={savingHome} onClick={() => setHome(value)}
                className={`min-h-11 px-5 font-semibold first:rounded-l-[5px] last:rounded-r-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] disabled:opacity-60 ${profile.nationality === value ? "bg-[#0F2238] text-white" : "text-[#0F2238]"}`}>
                {label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
