import { useState, type FormEvent } from "react";
import axios from "axios";
import url from "@/lib/url";
import { useAuth } from "@/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import AuthLayout, { Field, primaryButtonClass } from "@/components/AuthLayout";

/** Shown once to accounts created before email was required. */
export default function AddEmail() {
  const { emailAdded, logout } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      await axios.post(`${url}/account/email`, { email: email.trim() }, { headers: { Authorization: localStorage.getItem("token") } });
      toast({ title: "Email saved" });
      emailAdded();
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Couldn't save your email. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      heading="One quick thing before you continue."
      blurb="Every LiteKite account now needs an email address. Add yours and you're straight back to your portfolio."
      cardTitle="Add your email"
    >
      <form onSubmit={submit} className="space-y-5">
        <Field id="email" label="Email" type="email" autoComplete="email" required maxLength={254}
          hint="Use your own email address." value={email} onChange={(e) => setEmail(e.target.value)} />
        {error && <p role="alert" className="text-sm font-semibold text-[#C23535]">{error}</p>}
        <Button type="submit" disabled={busy} className={primaryButtonClass}>{busy ? "Saving..." : "Save and continue"}</Button>
      </form>
      <p className="mt-6 text-center text-[#546A82]">
        <button onClick={logout} className="font-semibold text-[#0F2238] underline underline-offset-4">Log out</button>
      </p>
    </AuthLayout>
  );
}
