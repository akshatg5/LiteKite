import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RefreshCw } from "lucide-react";
import url from "@/lib/url";
import { t } from "@/lib/theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Status = "active" | "idle" | "dormant" | "never";
interface AdminUser {
  id: number; username: string | null; email: string | null; signup_method: "google" | "password";
  nationality: string | null; cash: number; indiancash: number; us_trades: number; india_trades: number;
  last_trade_at: string | null; status: Status;
}
interface Overview {
  generated_at: string;
  thresholds: { active_days: number; idle_days: number };
  totals: { users: number; active: number; idle: number; dormant: number; never: number; trades_24h: number; trades_7d: number; trades_all: number };
  trades_per_day: { date: string; trades: number }[];
  users: AdminUser[];
}

const TOKEN_KEY = "lk-admin-token"; // sessionStorage: gone when the tab closes
const INK = "#0F2238";

const STATUS: Record<Status, { label: string; dot: string }> = {
  active: { label: "Active", dot: "bg-[#0B7A50]" },
  idle: { label: "Idle", dot: "bg-[#FFC83D] ring-1 ring-[#0F2238]" },
  dormant: { label: "Dormant", dot: "bg-[#C23535]" },
  never: { label: "Never traded", dot: "border-2 border-[#546A82] bg-white" },
};

const ago = (iso: string | null, now: number) => {
  if (!iso) return "Never";
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  const days = Math.round(mins / 60 / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
};

function Login({ onSignedIn, notice }: { onSignedIn: (token: string) => void; notice: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(notice);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const res = await axios.post(`${url}/admin/login`, { username, password });
      onSignedIn(res.data.access_token);
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Couldn't sign in. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${t.page} flex min-h-[70vh] items-center justify-center p-4`}>
      <form onSubmit={submit} className="w-full max-w-sm rounded-lg border border-[#0F2238] bg-white p-6 shadow-[6px_6px_0_0_#0F2238]">
        <h1 className={`${t.display} text-2xl`}>Admin sign in</h1>
        <p className={`mt-1 text-sm ${t.muted}`}>For the LiteKite owner only.</p>
        <label className="mt-5 block text-sm font-semibold" htmlFor="admin-user">Username</label>
        <Input id="admin-user" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required className="mt-1 h-11 border-[#0F2238]" />
        <label className="mt-4 block text-sm font-semibold" htmlFor="admin-pass">Password</label>
        <Input id="admin-pass" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 h-11 border-[#0F2238]" />
        {error && <p role="alert" className="mt-3 text-sm text-[#C23535]">{error}</p>}
        <Button type="submit" disabled={busy} className={`${t.primary} mt-5 h-11 w-full`}>{busy ? "Signing in..." : "Sign in"}</Button>
      </form>
    </div>
  );
}

const Tile = ({ label, value, hint }: { label: string; value: number; hint?: string }) => (
  <div className="rounded-lg border border-[#0F2238]/20 bg-white p-4">
    <p className={`text-sm font-semibold ${t.muted}`}>{label}</p>
    <p className={`${t.display} mt-1 text-3xl`}>{value.toLocaleString()}</p>
    {hint && <p className={`mt-1 text-xs ${t.muted}`}>{hint}</p>}
  </div>
);

type SortKey = "last" | "trades" | "name";

function Dashboard({ token, onExpired, onSignOut }: { token: string; onExpired: () => void; onSignOut: () => void }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("last");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await axios.get<Overview>(`${url}/admin/overview`, { headers: { Authorization: `Bearer ${token}` } });
      setData(res.data);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) return onExpired();
      setError("The dashboard didn't load.");
    } finally {
      setLoading(false);
    }
  }, [token, onExpired]);

  useEffect(() => { load(); }, [load]);

  const now = data ? new Date(data.generated_at).getTime() : Date.now();
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data?.users ?? []).filter((u) =>
      (filter === "all" || u.status === filter) &&
      (!q || (u.username ?? "").toLowerCase().includes(q) || (u.email ?? "").toLowerCase().includes(q)));
    return list.sort((a, b) => {
      if (sort === "name") return (a.username ?? "").localeCompare(b.username ?? "");
      if (sort === "trades") return b.us_trades + b.india_trades - (a.us_trades + a.india_trades);
      return (b.last_trade_at ? new Date(b.last_trade_at).getTime() : 0) - (a.last_trade_at ? new Date(a.last_trade_at).getTime() : 0);
    });
  }, [data, filter, query, sort]);

  if (!data) {
    return (
      <div className={`${t.page} p-8`}>
        {error ? (
          <div role="alert" className="mx-auto max-w-md text-center">
            <p>{error}</p>
            <Button className={`${t.primary} mt-4 h-11 px-5`} onClick={load}>Try again</Button>
          </div>
        ) : <p role="status" className={`text-center ${t.muted}`}>Loading dashboard...</p>}
      </div>
    );
  }

  const { totals, thresholds } = data;
  const filters: { value: "all" | Status; label: string; n: number }[] = [
    { value: "all", label: "All", n: totals.users }, { value: "active", label: "Active", n: totals.active },
    { value: "idle", label: "Idle", n: totals.idle }, { value: "dormant", label: "Dormant", n: totals.dormant },
    { value: "never", label: "Never traded", n: totals.never },
  ];

  return (
    <div className={`${t.page} min-h-[70vh]`}>
      <div className="mx-auto max-w-[1300px] space-y-6 p-4 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className={`${t.display} text-3xl`}>Admin dashboard</h1>
            <p className={`text-sm ${t.muted}`}>Updated {new Date(data.generated_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={load} disabled={loading} className="h-11 gap-2 border-[#0F2238] bg-white font-semibold text-[#0F2238]">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh
            </Button>
            <Button variant="outline" onClick={onSignOut} className="h-11 border-[#0F2238] bg-white font-semibold text-[#0F2238]">Sign out</Button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-[#C23535]">{error} Showing the last data.</p>}

        <section aria-label="Summary" className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
          <Tile label="Users" value={totals.users} />
          <Tile label="Active" value={totals.active} hint={`Traded in the last ${thresholds.active_days} days`} />
          <Tile label="Idle" value={totals.idle} hint={`${thresholds.active_days + 1} to ${thresholds.idle_days} days`} />
          <Tile label="Dormant" value={totals.dormant} hint={`Over ${thresholds.idle_days} days`} />
          <Tile label="Never traded" value={totals.never} />
          <Tile label="Trades, 24 h" value={totals.trades_24h} />
          <Tile label="Trades, 7 days" value={totals.trades_7d} />
          <Tile label="Trades, all time" value={totals.trades_all} />
        </section>

        <section aria-label="Trades per day" className="rounded-lg border border-[#0F2238]/20 bg-white p-4">
          <h2 className={`${t.display} text-lg`}>Trades per day, last {data.trades_per_day.length} days</h2>
          <div className="mt-3 h-44">
            <ResponsiveContainer>
              <BarChart data={data.trades_per_day} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={INK} strokeOpacity={0.08} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: "#546A82", fontSize: 12 }}
                  tickFormatter={(d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" })} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} tick={{ fill: "#546A82", fontSize: 12 }} />
                <Tooltip cursor={{ fill: INK, fillOpacity: 0.06 }} contentStyle={{ border: `1px solid ${INK}`, borderRadius: 6, boxShadow: "none" }}
                  labelFormatter={(d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                  formatter={(v: number) => [v, "Trades"]} />
                <Bar dataKey="trades" fill={INK} radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-label="Users">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Filter by activity" className="flex flex-wrap rounded-md border border-[#0F2238] bg-white">
              {filters.map((f) => (
                <button key={f.value} aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}
                  className={`min-h-11 px-4 text-sm font-semibold first:rounded-l-[5px] last:rounded-r-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2238] ${filter === f.value ? "bg-[#0F2238] text-white" : "text-[#0F2238]"}`}>
                  {f.label} <span className="font-normal opacity-80">{f.n}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search username or email" aria-label="Search users"
                className="h-11 w-64 border-[#0F2238] bg-white" />
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort users"
                className="h-11 rounded-md border border-[#0F2238] bg-white px-3 text-sm font-semibold">
                <option value="last">Latest trade first</option>
                <option value="trades">Most trades first</option>
                <option value="name">Username A to Z</option>
              </select>
            </div>
          </div>

          {rows.length === 0 ? (
            <p className={`mt-3 rounded-lg border border-[#0F2238]/20 bg-white p-8 text-center ${t.muted}`}>No users match.</p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-lg border border-[#0F2238]/20 bg-white">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className={`border-b border-[#0F2238]/20 ${t.muted}`}>
                  <tr>
                    <th scope="col" className="p-3 font-semibold">User</th>
                    <th scope="col" className="p-3 font-semibold">Status</th>
                    <th scope="col" className="p-3 font-semibold">Last trade</th>
                    <th scope="col" className="p-3 text-right font-semibold">US trades</th>
                    <th scope="col" className="p-3 text-right font-semibold">India trades</th>
                    <th scope="col" className="p-3 font-semibold">Signed up with</th>
                    <th scope="col" className="p-3 font-semibold">Home market</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.id} className="border-b border-[#0F2238]/10 last:border-b-0">
                      <td className="p-3">
                        <p className="font-semibold">{u.username ?? `User ${u.id}`}</p>
                        {u.email && <p className={t.muted}>{u.email}</p>}
                      </td>
                      <td className="p-3">
                        <span className="inline-flex items-center gap-2 font-semibold">
                          <span className={`h-3 w-3 rounded-full ${STATUS[u.status].dot}`} aria-hidden="true" />{STATUS[u.status].label}
                        </span>
                      </td>
                      <td className="p-3" title={u.last_trade_at ? new Date(u.last_trade_at).toLocaleString() : undefined}>{ago(u.last_trade_at, now)}</td>
                      <td className="p-3 text-right">{u.us_trades}</td>
                      <td className="p-3 text-right">{u.india_trades}</td>
                      <td className="p-3">{u.signup_method === "google" ? "Google" : "Password"}</td>
                      <td className="p-3">{u.nationality ?? "Not set"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className={`mt-2 text-sm ${t.muted}`}>
            Status comes from each user's latest buy or sell in either market. There is no sign-up date or last-login time stored, so
            "never traded" includes both brand-new and abandoned accounts.
          </p>
        </section>
      </div>
    </div>
  );
}

export default function Admin() {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_KEY));
  const [notice, setNotice] = useState("");

  const signIn = (tok: string) => { sessionStorage.setItem(TOKEN_KEY, tok); setNotice(""); setToken(tok); };
  const signOut = useCallback(() => { sessionStorage.removeItem(TOKEN_KEY); setToken(null); }, []);
  const expired = useCallback(() => { signOut(); setNotice("Your session ended. Sign in again."); }, [signOut]);

  return token ? <Dashboard token={token} onExpired={expired} onSignOut={signOut} /> : <Login onSignedIn={signIn} notice={notice} />;
}
