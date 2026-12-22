import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";

/*
  Shared shell for the Login and Register pages.
  Tokens match the landing page: sky #E8F0F7, ink #0F2238, string #546A82, kite #FFC83D.
*/

export const primaryButtonClass =
  "h-11 w-full bg-[#FFC83D] text-[#0F2238] font-semibold hover:bg-[#f5bb26] focus-visible:ring-2 focus-visible:ring-[#0F2238] focus-visible:ring-offset-2 disabled:opacity-60";

const KiteMark = () => (
  <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
    <path d="M12 2 20 10 12 18 4 10Z" fill="#FFC83D" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M12 2v16M4 10h16" stroke="currentColor" strokeWidth="1.2" />
    <path d="M12 18c0 2.2 3 2.2 3 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

type FieldProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  hint?: string;
};

export const Field = ({ id, label, hint, className, ...inputProps }: FieldProps) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="block text-sm font-semibold text-[#0F2238]">
      {label}
    </label>
    <Input
      id={id}
      aria-describedby={hint ? `${id}-hint` : undefined}
      className={`h-11 rounded-md border-[#0F2238]/40 bg-white px-3 text-base text-[#0F2238] shadow-none focus-visible:ring-2 focus-visible:ring-[#0F2238] ${className ?? ""}`}
      {...inputProps}
    />
    {hint && (
      <p id={`${id}-hint`} className="text-sm text-[#546A82]">
        {hint}
      </p>
    )}
  </div>
);

export const OrDivider = () => (
  <div className="my-6 flex items-center gap-3 text-sm text-[#546A82]" role="separator" aria-label="or">
    <span className="h-px flex-1 bg-[#0F2238]/20" />
    <span>or</span>
    <span className="h-px flex-1 bg-[#0F2238]/20" />
  </div>
);

type AuthLayoutProps = {
  heading: string;
  blurb: string;
  cardTitle: string;
  children: ReactNode;
};

const AuthLayout = ({ heading, blurb, cardTitle, children }: AuthLayoutProps) => (
  <div className="min-h-[calc(100vh-4rem)] bg-[#E8F0F7] text-[#0F2238]">
    <style>{`
      @import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Public+Sans:wght@400;500;600&display=swap");
      .lk-auth { font-family: "Public Sans", system-ui, sans-serif; }
      .lk-auth-display { font-family: "Bricolage Grotesque", "Public Sans", system-ui, sans-serif; letter-spacing: -0.02em; }
    `}</style>
    <div className="lk-auth mx-auto grid max-w-5xl items-center gap-10 px-6 py-10 lg:grid-cols-[1fr_26rem] lg:gap-16 lg:py-16">
      <div>
        <Link to="/" className="inline-flex items-center gap-2">
          <KiteMark />
          <span className="lk-auth-display text-xl font-extrabold">Litekite</span>
        </Link>
        <h1 className="lk-auth-display mt-6 max-w-md text-4xl font-extrabold leading-[1.05] sm:text-5xl">
          {heading}
        </h1>
        <p className="mt-4 max-w-md text-lg text-[#546A82]">{blurb}</p>
      </div>

      <div className="w-full rounded-xl border border-[#0F2238] bg-white p-6 shadow-[8px_8px_0_0_#0F2238] sm:p-8">
        <h2 className="lk-auth-display mb-6 text-2xl font-bold">{cardTitle}</h2>
        {children}
      </div>
    </div>
  </div>
);

export default AuthLayout;
