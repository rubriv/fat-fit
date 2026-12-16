# FatFit — Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1. Architecture | Docs, ERD, full schema + RLS as migrations, SQL integrity tests | **Done** (defaults pending confirmation) |
| 2. Foundation | Next.js 16 + TS strict + Tailwind + shadcn/ui, Supabase SSR auth, onboarding (create business), protected layout (sidebar + mobile bottom nav), business settings, PWA manifest, CI (lint, typecheck, SQL tests) | **Code done — needs Supabase project to run end-to-end** |
| 3. Catalogs | Products + variants + images, ingredients, suppliers + presentations + prices, customers + fiscal profiles, categories | |
| 4. Recipes & costing | Recipe editor, versions (draft/activate/duplicate/compare), cost per unit/variant, supplier comparison, production calculator | |
| 5. Inventory & purchases | Purchases (create/receive/cancel), lots & expiry, movements history, adjustments/waste, low-stock and expiry alerts | |
| 6. Production & orders | Advance production, orders CRUD, produce/deliver/cancel flows with dialogs, edit produced orders (`update_produced_order`), void batch | |
| 7. Administration | Payments, invoice tracking + file uploads, expenses, dashboard, reports + CSV | |
| 8. Quality & deploy | Vitest unit/integration, Playwright E2E (iPhone + desktop viewports), tenant isolation suite on real Supabase, security review, Vercel production deploy docs | |

Tests run after every module (`supabase/tests` + Vitest + Playwright as they appear).

## Later (not in MVP)
PAC/CFDI stamping, subscriptions and billing, multi-user invitations UI, customer returns after delivery, mass↔volume conversions by density, offline mode.
