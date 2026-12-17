import "server-only";
import { withCustomer } from "@/lib/domain/customers";
import { createClient } from "@/lib/supabase/server";
import { zonedInputToIso } from "@/lib/domain/dates";
import { nextDay, profitAndLoss, summarizeByProduct } from "@/lib/domain/reports";

export type Period = { from: string; to: string }; // inclusive dates, business timezone

/** UTC instants covering whole local days. */
export function periodBounds(p: Period, timeZone: string) {
  return { start: zonedInputToIso(`${p.from}T00:00`, timeZone), end: zonedInputToIso(`${nextDay(p.to)}T00:00`, timeZone) };
}

// Revenue is recognised when an order is delivered.
export async function deliveredSales(businessId: string, p: Period, timeZone: string) {
  const supabase = await createClient();
  const { start, end } = periodBounds(p, timeZone);
  const { data: orders } = await supabase
    .from("orders")
    .select("id, order_number, delivered_at, discount, customer_name, customer:customers(name)")
    .eq("business_id", businessId)
    .eq("status", "delivered")
    .gte("delivered_at", start)
    .lt("delivered_at", end)
    .order("delivered_at");
  const ids = (orders ?? []).map((o) => o.id);
  const [{ data: totals }, { data: items }] = ids.length
    ? await Promise.all([
        supabase.from("order_totals").select("order_id, total, cost").in("order_id", ids),
        supabase.from("order_items").select("order_id, product_units, line_total, cost_snapshot, variant:product_variants(product:products(name))").in("order_id", ids),
      ])
    : [{ data: [] as { order_id: string | null; total: number | null; cost: number | null }[] }, { data: [] }];
  const totalOf = new Map((totals ?? []).map((t) => [t.order_id, t]));
  const rows = (orders ?? []).map(withCustomer).map((o) => ({ ...o, total: Number(totalOf.get(o.id)?.total ?? 0), cost: Number(totalOf.get(o.id)?.cost ?? 0) }));
  // order-level discounts are spread over products by revenue share
  const discountOf = new Map((orders ?? []).map((o) => [o.id, Number(o.discount)]));
  const grossOf = new Map<string, number>();
  for (const i of items ?? []) grossOf.set(i.order_id, (grossOf.get(i.order_id) ?? 0) + Number(i.line_total));
  const byProduct = summarizeByProduct(
    (items ?? []).map((i) => {
      const gross = grossOf.get(i.order_id) ?? 0;
      const share = gross > 0 ? Number(i.line_total) / gross : 0;
      return {
        productName: i.variant?.product?.name ?? "—",
        units: Number(i.product_units ?? 0),
        revenue: Number(i.line_total) - (discountOf.get(i.order_id) ?? 0) * share,
        cost: Number(i.cost_snapshot ?? 0),
      };
    }),
  );
  return { orders: rows, byProduct, sales: rows.reduce((s, r) => s + r.total, 0), cost: rows.reduce((s, r) => s + r.cost, 0) };
}

export async function paymentsIn(businessId: string, p: Period, timeZone: string) {
  const supabase = await createClient();
  const { start, end } = periodBounds(p, timeZone);
  const { data } = await supabase
    .from("payments")
    .select("id, paid_at, amount, method, reference, order:orders(order_number, customer_name, customer:customers(name))")
    .eq("business_id", businessId)
    .is("voided_at", null)
    .gte("paid_at", start)
    .lt("paid_at", end)
    .order("paid_at");
  const rows = (data ?? []).map((r) => ({ ...r, order: r.order ? withCustomer(r.order) : r.order }));
  return {
    rows,
    total: rows.reduce((s, r) => s + Number(r.amount), 0),
    cash: rows.filter((r) => r.method === "cash").reduce((s, r) => s + Number(r.amount), 0),
    transfer: rows.filter((r) => r.method === "transfer").reduce((s, r) => s + Number(r.amount), 0),
  };
}

export async function expensesIn(businessId: string, p: Period) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("expenses")
    .select("id, expense_date, description, amount, payment_method, category:categories(name)")
    .eq("business_id", businessId)
    .is("voided_at", null)
    .gte("expense_date", p.from)
    .lte("expense_date", p.to)
    .order("expense_date");
  const rows = data ?? [];
  const byCategory = new Map<string, number>();
  for (const r of rows) byCategory.set(r.category?.name ?? "—", (byCategory.get(r.category?.name ?? "—") ?? 0) + Number(r.amount));
  return { rows, total: rows.reduce((s, r) => s + Number(r.amount), 0), byCategory: [...byCategory.entries()].sort((a, b) => b[1] - a[1]) };
}

export async function wasteIn(businessId: string, p: Period, timeZone: string) {
  const supabase = await createClient();
  const { start, end } = periodBounds(p, timeZone);
  const [{ data: moves }, { data: batches }] = await Promise.all([
    supabase.from("inventory_movements").select("quantity, unit_cost").eq("business_id", businessId).eq("movement_type", "waste").gte("occurred_at", start).lt("occurred_at", end),
    supabase.from("production_batches").select("waste_qty, unit_cost").eq("business_id", businessId).eq("status", "completed").gt("waste_qty", 0).gte("produced_at", start).lt("produced_at", end),
  ]);
  return {
    ingredients: (moves ?? []).reduce((s, m) => s + Math.abs(Number(m.quantity)) * Number(m.unit_cost), 0),
    productUnits: (batches ?? []).reduce((s, b) => s + Number(b.waste_qty ?? 0), 0),
  };
}

export async function purchasesIn(businessId: string, p: Period, timeZone: string) {
  const supabase = await createClient();
  const { start, end } = periodBounds(p, timeZone);
  const { data } = await supabase.from("purchases").select("id").eq("business_id", businessId).eq("status", "received").gte("received_at", start).lt("received_at", end);
  const ids = (data ?? []).map((r) => r.id);
  const { data: totals } = ids.length ? await supabase.from("purchase_totals").select("total").in("purchase_id", ids) : { data: [] as { total: number | null }[] };
  return { count: ids.length, total: (totals ?? []).reduce((s, t) => s + Number(t.total ?? 0), 0) };
}

export async function getReport(businessId: string, p: Period, timeZone: string) {
  const [sales, payments, expenses, waste, purchases] = await Promise.all([
    deliveredSales(businessId, p, timeZone),
    paymentsIn(businessId, p, timeZone),
    expensesIn(businessId, p),
    wasteIn(businessId, p, timeZone),
    purchasesIn(businessId, p, timeZone),
  ]);
  return { sales, payments, expenses, waste, purchases, pnl: profitAndLoss({ sales: sales.sales, cost: sales.cost, expenses: expenses.total }) };
}
