# FatFit — Database (Phase 1)

Source of truth: `supabase/migrations/*.sql` (8 migrations). Validated on PostgreSQL 16 with `supabase/tests/integrity.sql` (56 assertions: tenant isolation, idempotency, FEFO, reversals, immutability).

## 1. Entity-relationship diagram

```mermaid
erDiagram
  businesses ||--o{ business_members : has
  profiles ||--o{ business_members : "is member"
  businesses ||--o{ categories : owns

  products ||--o{ product_variants : "sold as"
  products ||--|| recipes : has
  recipes ||--o{ recipe_versions : versions
  recipe_versions ||--o{ recipe_items : contains
  ingredients ||--o{ recipe_items : "used in"
  product_variants ||--o{ variant_packaging : "packed with"
  ingredients ||--o{ variant_packaging : "packaging item"

  suppliers ||--o{ supplier_ingredients : sells
  ingredients ||--o{ supplier_ingredients : "sold by"
  supplier_ingredients ||--o{ supplier_prices : "price history"

  suppliers ||--o{ purchases : ""
  purchases ||--o{ purchase_items : ""
  purchase_items ||--o| inventory_lots : creates
  ingredients ||--o{ inventory_lots : ""
  inventory_lots ||--o{ inventory_movements : ""
  inventory_movements |o--o| inventory_movements : reverses

  products ||--o{ production_batches : ""
  recipe_versions ||--o{ production_batches : "made with"
  production_batches ||--o{ finished_goods_movements : "lot of"

  customers ||--o{ customer_fiscal_profiles : ""
  customers ||--o{ orders : places
  orders ||--o{ order_items : ""
  product_variants ||--o{ order_items : ""
  orders ||--o{ order_fulfillments : "fulfilled by"
  production_batches |o--o{ order_fulfillments : ""
  orders ||--o{ payments : ""
  orders ||--o| order_invoices : ""
  customer_fiscal_profiles |o--o{ order_invoices : ""
  categories ||--o{ expenses : ""
```

(All tables also carry `business_id → businesses`, omitted for readability.)

## 2. Tables by module

| Module | Table | Purpose / notes |
|---|---|---|
| Tenancy | `businesses` | Tenant. Settings: timezone, currency, `allow_negative_stock`, `purchase_tax_is_cost`. |
| | `profiles` | 1:1 with `auth.users`, created by trigger. |
| | `business_members` | user ↔ business, `role` owner/admin/staff, `status`. |
| | `business_counters` | Per-tenant sequences (order numbers, batch numbers). |
| | `audit_log` | Append-only log of critical actions (who, what, payload). |
| Catalogs | `categories` | `kind` product / ingredient / expense. |
| | `products` | Base product (e.g. Galleta chispas). `unit_label` = what one unit is called. |
| | `product_variants` | Sellable presentations: `units_per_variant`, `price`. |
| | `ingredients` | `kind` ingredient / packaging, `base_unit`, `min_stock`, `reference_unit_cost`. |
| | `variant_packaging` | Packaging consumed per sold variant (box, sticker). |
| | `suppliers`, `supplier_ingredients` | Presentation per supplier: `package_qty` + `purchase_unit`. |
| | `supplier_prices` | **Append-only** price history, normalized to base unit by trigger. |
| | `customers`, `customer_fiscal_profiles` | RFC, razón social, CP fiscal, régimen, uso CFDI; many per customer, one default. |
| Recipes | `recipes`, `recipe_versions`, `recipe_items` | One recipe per product; versions draft → active → archived; frozen once active. |
| Inventory | `inventory_lots` | Created by every positive movement; `expires_on`, `unit_cost`. |
| | `inventory_movements` | **Append-only**, signed qty in base unit, type, reason, source, `reverses_movement_id UNIQUE`. |
| Purchases | `purchases`, `purchase_items` | pending → received / cancelled. Items frozen after receipt. Totals generated. |
| Production | `production_batches` | mode advance/order, planned vs produced qty, waste, cost, `recipe_snapshot`. |
| | `finished_goods_movements` | **Append-only** product-unit stock, lots = advance batches. |
| Orders | `orders`, `order_items` | Sequential number per tenant, status, cost snapshot per item. |
| | `order_fulfillments` | How each product was covered: from stock vs produced, batch, cost. |
| Money | `payments` | Many per order, voidable, never deleted, amounts immutable. |
| | `order_invoices` | CFDI info per order (status, UUID, serie, folio, XML/PDF paths, PAC fields for later). |
| | `expenses` | Category, amount, method, optional receipt; voidable. |

## 3. Views (all `security_invoker`, so RLS applies)

`ingredient_stock`, `inventory_lot_stock`, `expiring_lots`, `finished_goods_stock`, `supplier_ingredient_latest_price`, `ingredient_cheapest_supplier`, `recipe_version_costs`, `variant_costs`, `purchase_totals`, `order_totals`, `order_balances` (paid, balance, payment_status).

## 4. RPCs (schema `app`)

| Function | Effect |
|---|---|
| `create_business(name, tz)` | Creates tenant, caller becomes owner. |
| `create_recipe_version(product, yield, copy_from?)` | New draft (empty or duplicated). |
| `activate_recipe_version(version)` | Draft → active, previous active → archived. Owner/admin. |
| `receive_purchase(purchase)` | Lots + movements + price history + reference cost. Idempotent. |
| `cancel_purchase(purchase, reason)` | Only pending purchases. |
| `record_inventory_adjustment(...)` | Manual in/out/waste/return with mandatory reason. |
| `produce_batch(product, planned, produced?)` | Advance production → finished stock. |
| `preview_production(product, qty)` | Required vs available, for confirm dialogs. |
| `produce_order(order, use_stock, allow_negative)` | Pending → produced. Atomic, idempotent. |
| `deliver_order(order)` | Produced → delivered. Payments untouched. |
| `cancel_order(order, reason, return_ingredients?, return_finished_goods?)` | See business rules §6. |

Planned for later phases: `update_produced_order`, `void_production_batch`, `adjust_finished_goods`, report functions.

## 5. RLS strategy

* Every table: RLS enabled, `SELECT` only if `private.is_member(business_id)`.
* Catalog tables (`crud`): members may INSERT/UPDATE rows of their business; no DELETE (deactivate instead).
* Ledger tables (`readonly`): lots, movements, batches, finished goods, fulfillments, recipes/versions → no client writes at all; only `app.*` functions.
* Status/lifecycle columns of `orders`, `order_items`, `purchases`: column-level GRANTs exclude them.
* `business_members`: only owners manage; `audit_log`: owners/admins read.
* Storage: private buckets `product-images`, `receipts`, `invoices`; first path segment must be a business the user belongs to.
* `anon` has no grants on business data.
* Membership helpers are `SECURITY DEFINER STABLE` to avoid recursive RLS and keep policies fast.

## 6. Running the SQL tests locally

```bash
PGHOST=localhost PGUSER=postgres npm run test:sql   # prints ALL TESTS PASSED
```
