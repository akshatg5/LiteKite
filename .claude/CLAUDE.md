# Frontend: React client for the mock exchange (LiteKite)

Every agent that works here reads this file, so keep it under 60 lines.

## Commands
- Run: `npm run dev` (Vite)
- Test: none configured
- Lint: `npm run lint`
- Build: `npm run build` (tsc -b && vite build)
- Env: `VITE_BACKEND_URL` (read in `src/lib/url.ts`), `VITE_GOOGLE_CLIENT_ID`. Public values only.

## Layout
- Pages: `src/pages/` (Trade, Portfolio, IndiaPortfolio, History, Transactions, Quote, Profile, Login, Register, BuyIndianStocks, SellIndianStocks)
- Components: `src/components/` (Buy/Sell dialogs, Analyze*/SuggestStocks* AI dialogs, Graph, Sidebars); shadcn primitives in `src/components/ui/`
- API client: plain `axios` imported in ~20 files; base URL from `src/lib/url.ts`; AI calls via `aiPost` in `src/lib/ai.ts`
- State management: React context only (`src/AuthContext.tsx`: token in localStorage, Authorization header on `axios.defaults`, 401 response interceptor)
- Design tokens and style guidance: `.claude/AGENTS.md`

## Backend
- Path: ../Finance-CS50 (Flask, `api/`). The API contract comes from `docs/features/<slug>/03-analysis.md` there.

## Rules (edit to match the project)
- All HTTP goes through one axios instance; auth and error handling live in its interceptors.
- Every request has loading, error and empty states.
- Disable order buttons while a request is in flight.
- No secrets in frontend code or public env variables.
- Do not compute authoritative balances or prices on the client.

## Known gaps (code breaks the rules; fix only when asked)
- Global `axios` is used directly in ~20 files, no shared instance. `aiPost` reads the token from localStorage and sets its own header.
- `@google/generative-ai` is still in package.json; no source imports it. Remove so AI stays server-side only.
- Buy/sell dialogs and pages do disable on `loading`; other request states (error/empty) are inconsistent across pages.
- No tests.
