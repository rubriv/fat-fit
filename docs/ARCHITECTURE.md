# FatFit — Architecture (Phase 1)

Status: **proposal, waiting for approval**. Nothing outside the database schema is implemented yet.

## 1. Overview

```
 iPhone (PWA) / desktop browser
            │  HTTPS
            ▼
 ┌─────────────────────────────── Vercel ───────────────────────────────┐
 │ Next.js (App Router, TypeScript strict)                              │
 │  • Server Components read data with the user's session (RLS applies) │
 │  • Server Actions validate input with Zod, then call Supabase:       │
 │      - plain inserts/updates for catalogs (RLS-checked)              │
 │      - RPCs in schema `app` for every critical operation             │
 │  • proxy.ts refreshes the Supabase session, protects routes     │
 └──────────────────────────────────────────────────────────────────────┘
            │  supabase-js (anon key + user JWT; never the service key)
            ▼
 ┌─────────────────────────────── Supabase ─────────────────────────────┐
 │ Auth (email + password, magic link optional)                         │
 │ Postgres                                                             │
 │   public.*   tables + security_invoker views, RLS on every table     │
 │   app.*      SECURITY DEFINER RPCs (receive purchase, produce, …)    │
 │   private.*  helpers (membership checks, FEFO, counters) – not exposed│
 │ Storage: private buckets, path = {business_id}/…, RLS on objects     │
 └──────────────────────────────────────────────────────────────────────┘
```

## 2. Key decisions (ADR summary)

| # | Decision | Why |
|---|----------|-----|
| ADR-01 | **Shared database, `business_id` on every tenant row, RLS everywhere.** | Simplest multi-tenant model on Supabase; isolation enforced by Postgres, not by the UI. |
| ADR-02 | **Composite foreign keys `(business_id, x_id)`.** Every parent has `UNIQUE (business_id, id)`. | A row can never point to another tenant's row, even with a forged id. Tested. |
| ADR-03 | **`business_id` is immutable** (trigger on every tenant table). | Prevents "moving" a row into another tenant where the user is also a member. |
| ADR-04 | **Critical operations are Postgres functions** (`app.receive_purchase`, `app.produce_batch`, `app.produce_order`, `app.cancel_order`, `app.record_inventory_adjustment`, …). One RPC = one transaction. | Atomicity, row locks, idempotency and FEFO can only be guaranteed inside the database. Next.js only validates and calls them. |
| ADR-05 | **Stock = sum of movements.** No editable stock column anywhere. Movements are append-only (trigger blocks UPDATE/DELETE even for the DB owner). | Reconstructable, auditable inventory. Corrections are new movements. |
| ADR-06 | **Two separate inventories**: ingredients (`inventory_movements`, base units) and finished goods (`finished_goods_movements`, product units). | Solves advance vs order production and double consumption cleanly. |
| ADR-07 | **Lots for every positive ingredient movement**, FEFO consumption, lot cost = actual purchase cost. | Expiration tracking + real cost of each batch. |
| ADR-08 | **Recipe versions are immutable once active**; batches store a `recipe_snapshot` (quantities + costs); order items store `cost_snapshot`. | Changing a recipe never rewrites history. |
| ADR-09 | **Two cost notions**: *reference cost* (last received purchase per base unit) for estimates/pricing, *actual cost* (lot costs consumed FEFO) for production and margins. | Estimates stay simple; reports use what was really spent. |
| ADR-10 | **Payment status is derived** (view `order_balances`), never stored. Payments and expenses are voided, never deleted. | Order / payment / invoice states stay independent and consistent. |
| ADR-11 | **Idempotent RPCs** guarded by `SELECT … FOR UPDATE` on the header row + status check; reversals use `UNIQUE (reverses_movement_id)`. | Double taps on a phone can never consume or reverse twice. |
| ADR-12 | **Clients cannot write status/lifecycle columns** (column-level GRANTs). | Status only moves through the RPCs that apply their side effects. |
| ADR-13 | **Units**: g, kg, ml, l, pcs with dimension check (mass/volume/count). Stored in the ingredient's base unit; conversion only within a dimension. | "Never allow incompatible conversions." |
| ADR-14 | **Money** `numeric(14,2)`, quantities `numeric(14,4)`, unit costs `numeric(16,6)`. Currency per business (default MXN), timezone per business (default America/Mexico_City). | No float rounding; SaaS-ready. |
| ADR-15 | **No service-role key in the app at all** for the MVP. | Everything a user does runs under their JWT + RLS. The key is only used by migrations/CI. |

## 3. Request flow for a critical operation

Example: mark order #42 as produced.

1. UI: confirm dialog shows `app.preview_production` (required vs available, shortages).
2. Server Action: Zod-validate `{orderId, useStock}` → `supabase.rpc('produce_order', …)`.
3. Postgres (one transaction): lock order → idempotency check → take finished goods FIFO → run order batch (lock ingredients in id order, FEFO lots) → packaging → cost snapshots → status `produced` → audit row.
4. Any error (e.g. `INSUFFICIENT_STOCK`) rolls back everything; the action maps the hint to a friendly Spanish message.

## 4. Front-end structure

```
fatfit/
├─ app/
│  ├─ (auth)/login, signup, forgot-password
│  ├─ (onboarding)/new-business
│  ├─ (app)/                      # protected, layout with sidebar / bottom nav
│  │  ├─ dashboard/
│  │  ├─ orders/  [id]/  new/
│  │  ├─ production/
│  │  ├─ products/  [id]/ (variants, recipe tab, versions)
│  │  ├─ ingredients/  [id]/
│  │  ├─ inventory/ (stock, lots, movements, adjustments)
│  │  ├─ purchases/  [id]/
│  │  ├─ suppliers/  [id]/
│  │  ├─ customers/  [id]/
│  │  ├─ payments/ expenses/ invoices/
│  │  ├─ reports/
│  │  └─ settings/ (business, members)
│  ├─ manifest.ts                 # PWA manifest
│  └─ api/ (only if needed: CSV export streams)
├─ components/
│  ├─ ui/                         # shadcn/ui primitives
│  └─ shared/                     # DataTable, EmptyState, ConfirmDialog, MoneyInput, UnitQtyInput…
├─ features/<module>/             # per module: queries.ts, actions.ts, schemas.ts (Zod), components/
├─ lib/
│  ├─ supabase/ (server.ts, client.ts, middleware.ts)
│  ├─ domain/ (units.ts, money.ts, costing.ts – pure, unit-tested, mirrors SQL rules)
│  └─ errors.ts (maps DB hints → Spanish messages)
├─ types/database.ts              # generated by `supabase gen types`
├─ supabase/
│  ├─ migrations/                 # versioned SQL (this phase)
│  ├─ seed.sql
│  └─ tests/                      # SQL integrity + isolation tests
├─ tests/ (unit, integration, e2e with Playwright)
└─ docs/
```

Rules: business logic lives in SQL functions or `lib/domain` (pure TS), never in components. Components get typed data from `features/*/queries.ts`.

## 5. Mobile / PWA

* Mobile-first; bottom tab bar on phones (Pedidos, Producción, Inventario, Más), sidebar on ≥ md.
* `manifest.ts` + icons + `apple-touch-icon`, `display: standalone`, theme cream/brown.
* Service worker only for app shell caching (no offline writes in MVP: inventory integrity needs the server).

## 6. Visual direction

Warm artisan palette (cream `#FBF6EE`, beige `#EADBC8`, cocoa `#6B4226`, caramel accent `#C8873A`), rounded cards, generous spacing, a serif display face for headings (e.g. Fraunces) with Inter for UI. Spanish (es-MX) UI, MXN formatting.

## 7. Technical risks and mitigations

| Risk | Mitigation |
|------|-----------|
| Stock = SUM(movements) gets slow with many rows | Indexes on (ingredient_id, lot_id). Years of a small bakery = tens of thousands of rows, fine. If needed later: a trigger-maintained `stock_cache` table, still derived. |
| Concurrent production on the same ingredient | Row lock on the ingredient (`FOR UPDATE`), ingredients locked in id order to avoid deadlocks. |
| SECURITY DEFINER functions bypass RLS | Every function calls `private.assert_member(business_id)` first, uses `search_path = ''`, and is covered by isolation tests. |
| Expired lots silently skipped by FEFO could block production | Preview shows shortages; expiring-lots alert prompts waste write-off. |
| Supabase free tier pauses after 7 days idle | Acceptable in development; upgrade or keep-alive before go-live. |
| Editing a produced order | Dedicated RPC (Phase 6) that applies only the differences (see BUSINESS_RULES §7). |

## 8. Implementation notes (Phases 2–4)

* **Next.js 16 with Cache Components.** Every read of the session sits behind `<Suspense>`; each route segment has a `loading.tsx` so navigations are instant. `requireUser()` calls `io()` before touching the session. `proxy.ts` (formerly middleware) refreshes the Supabase cookie and guards routes.
* **Forms** use `useFormAction` (`components/shared/use-form-action.ts`): validated server actions (Zod) that keep typed values on errors and still submit as POST before hydration, so nothing (passwords!) ever ends up in a URL. Covered by an E2E test with JavaScript disabled.
* **Tenant scoping in queries:** RLS isolates tenants, and every query also filters by the current `business_id` because a user may belong to several businesses.
* **Images** are resized to WebP (max 1200 px) in the browser and uploaded straight to the private `product-images` bucket under `{business_id}/products/{product_id}/`; the server action only accepts paths inside that folder.
* **shadcn/ui** components are kept in `components/ui` (written by hand in the shadcn style because the registry host is not reachable from the build environment; `components.json` is present so `npx shadcn add` works locally).

### Phase 4: recipes and costing
- `/products/[id]/recipe` holds the active version summary, the draft editor, margins per variant, the production calculator (`?qty=`) and the version history.
- Live numbers come from `lib/domain/costing.ts` (pure, unit-tested) and mirror the SQL views `recipe_version_costs` / `variant_costs`, which feed lists and the product page.
- Writes: drafts are created, activated and discarded only through `app.*` RPCs; draft yield/notes and items are plain table writes guarded by RLS and the frozen-version trigger.
- Migration 0009 adds draft discarding and the one-open-draft index; 0010 adds `ingredient_current_cost` so recipes have a cost before the first purchase.

### Phase 5: inventory and purchases
- `/purchases`: list (filter `?state=`), `/purchases/new` (header only), `/purchases/[id]` (items, totals, receive, cancel with reason). Items can come from a supplier presentation (prefills content and last price) or be entered manually.
- Receiving and cancelling go through `app.receive_purchase` / `app.cancel_purchase`; a received purchase is read-only and corrections are inventory movements.
- `/inventory` reads `ingredient_stock` and `expiring_lots` (warning window `EXPIRY_WARNING_DAYS` = 7); `/inventory/[id]` shows lots, paginated movements and the adjustment form (`app.record_inventory_adjustment`, reason required).
- `lib/domain/purchases.ts` mirrors the purchase_items generated columns and the receive cost formula for previews; `lib/domain/dates.ts` computes "today" in the business timezone.

### Phase 6: production and orders
- `/production`: GET preview (`?product=&qty=`, `app.preview_production`), then `app.produce_batch`; batch detail shows the recipe snapshot and real cost. `app.void_batch` (migration 0011) undoes an advance batch only while all its units are still in stock.
- `/orders`: default filter "Por entregar" (pending + produced) sorted by delivery date. Order detail shows what producing needs (finished goods first, then ingredients and packaging), then `app.produce_order`, `app.deliver_order`, `app.cancel_order` (the cancel dialog asks the inventory decisions the RPC requires).
- Migration 0011 also locks customer and discount once an order leaves `pending` (trigger `order_header_guard`).
- Delivery times are entered in the business timezone (`zonedInputToIso` / `isoToZonedInput` in `lib/domain/dates.ts`).

### Phase 7: administration
- Payments live on the order page (register, void with reason); `/payments` lists them plus receivables from `order_balances`. Amount can't exceed the balance.
- Invoices: one `order_invoices` row per order (upsert), status machine enforced by the schema and DB checks. PDF/XML go straight from the browser to the private `invoices` bucket under `{business}/orders/{order}/{uuid}.ext`; the server action only accepts paths with that shape (`lib/storage-paths.ts`). Downloads use 10-minute signed URLs.
- Expenses: `/expenses` by month, void with reason, optional receipt in the `receipts` bucket.
- Reports and dashboard: revenue is recognised when an order is **delivered**; cost is the snapshot written at production; net = gross − expenses (purchases are not subtracted, their cost is already in the product cost). CSV export at `/reports/export?kind=sales|payments|expenses&from&to` (BOM for Excel, formula-injection safe).
- Aggregation is done in TypeScript over the period's rows (`lib/domain/reports.ts`); move to SQL views if a business grows past a few thousand orders per month.
