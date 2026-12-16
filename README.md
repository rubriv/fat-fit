# FatFit — Bakery management (SaaS-ready)

Multi-tenant bakery management for small cookie businesses: products & variants, recipes with versioned costing, suppliers & price history, purchases, lot/FEFO inventory, advance and order-based production, orders, payments, CFDI invoice tracking, expenses and reports. Spanish (es-MX) UI, installable on iPhone as a PWA.

Stack: Next.js 16 (App Router, Cache Components, TypeScript strict) · Tailwind CSS 4 · shadcn/ui-style components · Lucide · Supabase (Postgres, Auth, Storage, RLS) · Vercel · Vitest · Playwright (Phase 8).

## Status
| Phase | |
|---|---|
| 1. Architecture | Done — see `docs/` |
| 2. Foundation | Done in code: auth, onboarding, tenant context, layout, settings, PWA. Needs a Supabase project to run end-to-end. |
| 3+ | See [docs/ROADMAP.md](docs/ROADMAP.md) |

Docs: [ARCHITECTURE](docs/ARCHITECTURE.md) · [DATABASE](docs/DATABASE.md) · [BUSINESS_RULES](docs/BUSINESS_RULES.md) · [ROADMAP](docs/ROADMAP.md)

## Getting started
1. Create a Supabase project (free tier).
2. In **Project Settings → API → Exposed schemas**, add `app` (the RPC schema).
3. Apply migrations: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
4. In **Auth → URL configuration**, add `https://<your-domain>/auth/callback` (and `http://localhost:3000/auth/callback`).
5. `cp .env.example .env.local` and fill `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
6. `npm install && npm run dev`.

The Supabase **service-role key is never used by the app**.

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | ESLint, `tsc --noEmit` |
| `npm test` | Vitest unit tests (`tests/unit`) |
| `npm run test:sql` | Applies all migrations to a fresh Postgres DB and runs `supabase/tests/integrity.sql` (tenant isolation, FEFO, idempotency, reversals). Uses `PGHOST`/`PGUSER`/`PGPASSWORD`. |

## Layout
```
app/(auth)          login, signup, server actions
app/(onboarding)    create first business
app/(app)           protected app shell (sidebar desktop, bottom bar mobile)
app/auth/callback   email-confirmation code exchange
proxy.ts            session refresh + route protection (Next 16 "proxy", formerly middleware)
features/<module>   schemas (Zod) + server actions per module
lib/                supabase clients, tenant context, domain logic, error mapping
supabase/           migrations, SQL tests, config
```
