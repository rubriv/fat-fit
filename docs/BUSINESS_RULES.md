# FatFit — Business rules (Phase 1)

Items marked **[DEFAULT — confirm]** are decisions the master plan did not settle. They are implemented this way unless Ruben says otherwise.

## 1. Tenancy
1. Every business record has `business_id`; isolation is enforced by RLS and composite FKs.
2. A user may belong to several businesses (future SaaS); the UI works on one "current business" at a time.
3. Roles: `owner`, `admin`, `staff`. MVP: only the owner exists. Owner/admin required for: activating recipe versions, authorizing negative stock, managing members.

## 2. Units
1. Units: g, kg, ml, l, pcs. Conversions only within mass, volume or count. kg↔g ×1000, l↔ml ×1000.
2. Each ingredient has one base unit; all stock is stored in it. The base unit cannot change once the ingredient was used.
3. Converting between mass and volume (e.g. ml of milk to g) is **not** supported. **[DEFAULT — confirm]**

## 3. Products, variants, recipes
1. A product is what is baked (a cookie). A variant is how it is sold (box of 6/12/24) with `units_per_variant` and its own price.
2. All variants share the product's recipe. Recipe yield is in product units (24 cookies).
3. Packaging (boxes, bags, stickers) is modelled as ingredients of kind `packaging`, linked per variant, and consumed when an order is produced. **[DEFAULT — confirm]**
4. Recipe versions: edit only as draft; activating freezes it and archives the previous one. Duplicating = new draft copied from any version.
5. Costing:
   * Estimate = recipe quantities × ingredient *current cost*: the reference cost (last received purchase per base unit) or, before the first purchase, the most recently recorded supplier price (view `ingredient_current_cost`, migration 0010).
   * A recipe has at most one open draft; a draft can be discarded (`app.delete_recipe_draft`), active/archived versions never.
   * Cost per unit = batch cost / yield. Cost per variant = unit cost × units_per_variant + packaging.
   * Real cost = what FEFO lots actually cost when consumed; stored in batch and order snapshots.

## 4. Suppliers and prices
1. A supplier presentation = package quantity + purchase unit (e.g. 2 kg bag). Its unit must be compatible with the ingredient.
2. Prices are appended, never edited. Each is normalized to cost per base unit. Cheapest supplier = lowest latest normalized price.
3. Receiving a purchase appends a price row (source `purchase`) and updates the ingredient's reference cost.
4. Purchase taxes (IVA) are **not** part of ingredient cost by default (setting `purchase_tax_is_cost`). **[DEFAULT — confirm]**

## 5. Inventory
1. Stock = sum of movements. No one, not even the DB owner, can edit or delete a movement.
2. Every entry creates a lot (with optional expiry and its cost). Exits draw from lots FEFO.
3. Expired lots are **skipped** by automatic consumption; they must be written off as waste. **[DEFAULT — confirm]**
4. Negative stock is blocked. It is only possible if the business enables it **and** an owner/admin authorizes it on that operation.
5. Manual adjustments, waste, returns and other movements require a reason.
6. Pending or cancelled purchases never touch inventory. A received purchase cannot be cancelled; use a return movement.

## 6. Production and orders
1. Two inventories: ingredients (base units) and finished goods (product units).
2. Advance production: consumes ingredients for the planned quantity, adds the produced quantity to finished stock. The difference is recorded as waste/yield difference; unit cost = cost / produced quantity.
3. Order Pending → Produced:
   1. For each product, take finished goods first (FIFO by batch), **then** produce only the missing units in an order batch. The user can turn off "use stock" for that order. **[DEFAULT — confirm]**
   2. Units taken from stock consume **no** ingredients (they were consumed when produced). This is what prevents double consumption.
   3. Packaging is consumed per variant sold.
   4. Item cost snapshots are written. All in one transaction; repeating the call does nothing.
4. Produced → Delivered. Delivery does not touch payments.
5. Cancelling:
   * Pending: just cancelled.
   * Produced: the app must ask "¿Regresar los ingredientes al inventario?" If yes, every ingredient and packaging movement made for this order is reversed once (linked to the original). If no, nothing changes.
   * Units that came from advance stock are never turned back into ingredients. A second question asks whether those units go back to finished stock (default proposed: yes, since an undelivered order still has the cookies). **[DEFAULT — confirm]**
   * Delivered orders cannot be cancelled (customer returns are a future feature). **[DEFAULT — confirm]**
   * The answers are stored on the order and in the audit log.
6. Order numbers are sequential per business, gap-free under normal use.

## 7. Editing a produced order (Phase 6)
* Quantity increase: take from finished stock, else produce the difference (new order batch).
* Quantity decrease: the extra units are moved into finished-goods stock (they physically exist) instead of "un-consuming" ingredients; packaging difference returns to stock. **[DEFAULT — confirm]**
* All via one RPC that applies only the differences, never re-running the full consumption.

## 8. Payments and invoicing
1. Payment status (unpaid / partial / paid) is computed from non-voided payments vs order total. Independent of order and invoice status.
2. Methods: cash, transfer. Many payments per order. Payments cannot be edited or deleted, only voided with a reason. No payments on cancelled orders.
3. Overpayment is allowed and shows as negative balance (customer credit). **[DEFAULT — confirm]**
4. Invoice per order: required yes/no, status not requested / pending / invoiced / cancelled, UUID, serie, folio, XML, PDF. "Invoiced" needs UUID and date. No PAC integration yet.
5. Prices entered on orders are final prices including IVA. **[DEFAULT — confirm]**

## 9. Expenses
Category (electricity, gas, water, transport, packaging, other — editable list), amount, date, method, optional receipt. Voided, never deleted.

## 10. History
Nothing financial or inventory-related is physically deleted. Catalog records are deactivated. Draft recipe versions and pending-purchase/order lines may be deleted because they have no effects yet.

## 11. Inconsistencies found in the master plan and how they are resolved
| Topic | Issue | Resolution |
|---|---|---|
| Order "Produced" vs advance production | Spec says "consume ingredients when produced" but also "never consume twice when using finished goods". | Fulfillment per product: stock first, produce remainder; `order_fulfillments` records the split. |
| Cancelling an order filled from stock | "Return ingredients" makes no sense for units produced in advance. | Two independent questions: ingredients (order batch + packaging) and finished goods. |
| "Packaging costs" with no packaging entity | Costing needs packaging but there is no module for it. | Packaging = ingredients of kind `packaging`, linked per variant. |
| "Stock modified by changes to produced orders" | Unclear whether to return ingredients or keep cookies. | §7 default: surplus becomes finished stock. |
| Ingredient "reference cost" vs FEFO real cost | Spec asks for both recipe cost and historical accuracy. | Reference cost for estimates; actual lot cost in snapshots (ADR-09). |
| "Purchase status" values undefined | — | pending / received / cancelled. |
| Delivered orders cancellation | Not specified. | Not allowed in MVP. |
| Expired stock | FEFO alone would consume expired lots. | Expired lots skipped; explicit waste. |

## Added in Phase 6
- An advance batch can be voided (with a reason) only if none of its units left finished-goods stock; ingredients are returned through reversal movements.
- After an order is produced, its customer and discount are fixed; delivery date and notes can still change.

## Added in Phase 7
- Sales are counted on delivery date; "cobrado" is counted on payment date. They can differ (deposits, credit).
- A payment can't exceed the order balance; payments and expenses are voided with a reason, never deleted.
- Order-level discounts are spread across products by revenue share in the "sales by product" report.

## Access
- No public sign-up (decided by the owner, 2026-12-17). Users are created in Supabase Auth by the owner; each signs in and creates or joins a business.
- FatFit takes and ships orders; it is not a point of sale. Every order names its customer: either a registered customer (`customer_id`) or an occasional one typed by name (`customer_name`, migration 0013, check `orders_customer_present`). The order form autocompletes registered customers; typing a registered name exactly links it.
