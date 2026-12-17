# FatFit — Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1. Architecture | Docs, ERD, full schema + RLS as migrations, SQL integrity tests | **Done** (defaults pending confirmation) |
| 2. Foundation | Next.js 16 + TS strict + Tailwind + shadcn/ui, Supabase SSR auth, onboarding (create business), protected layout (sidebar + mobile bottom nav), business settings, PWA manifest, CI (lint, typecheck, SQL tests) | **Done** — verified E2E against a local Supabase stack |
| 3. Catalogs | Products + variants + images, ingredients, suppliers + presentations + prices, customers + fiscal profiles, categories | **Done** — 18 Playwright tests (iPhone + desktop) |
| 4. Recipes & costing | Recipe editor, versions (draft/activate/duplicate/compare), cost per unit/variant, supplier comparison, production calculator | **Done** — 20 Playwright tests, 62 SQL assertions |
| 5. Inventory & purchases | Purchases (create/receive/cancel), lots & expiry, movements history, adjustments/waste, low-stock and expiry alerts | **Done** — 24 Playwright tests; dashboard shows real setup progress and inventory alerts |
| 6. Production & orders | Advance production, orders CRUD, produce/deliver/cancel flows with dialogs, edit produced orders (`update_produced_order`), void batch | **Done** — 26 Playwright tests, 68 SQL assertions. Editing items of a produced order is deferred (cancel + new order for now); notes and delivery date stay editable |
| 7. Administration | Payments, invoice tracking + file uploads, expenses, dashboard, reports + CSV | **Done** — 28 Playwright tests |
| 8. Quality & deploy | Vitest unit/integration, Playwright E2E (iPhone + desktop viewports), tenant isolation suite on real Supabase, security review, Vercel production deploy docs | **Done** — `tests/integration/isolation.test.ts`, security headers, `docs/DEPLOY.md` |

Tests run after every module (`supabase/tests` + Vitest + Playwright as they appear).

## Later (not in MVP)
PAC/CFDI stamping, subscriptions and billing, multi-user invitations UI, customer returns after delivery, mass↔volume conversions by density, offline mode, editing items of an already produced order (`update_produced_order`), finished-goods waste/adjustments UI, SQL-side report aggregation for large volumes, server-side lock against two simultaneous payments exceeding the balance.
