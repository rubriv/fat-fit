import "server-only";
import { withCustomer } from "@/lib/domain/customers";
import { createClient } from "@/lib/supabase/server";
import type { ListParams } from "@/lib/list-params";

export async function getOrderPayments(orderId: string) {
  const supabase = await createClient();
  const [{ data: balance }, { data: payments }] = await Promise.all([
    supabase.from("order_balances").select("total, paid, balance, payment_status").eq("order_id", orderId).maybeSingle(),
    supabase.from("payments").select("id, paid_at, amount, method, reference, notes, voided_at, void_reason").eq("order_id", orderId).order("paid_at", { ascending: false }),
  ]);
  return { balance, payments: payments ?? [] };
}

export async function listPayments(businessId: string, p: ListParams, method: "cash" | "transfer" | "all") {
  const supabase = await createClient();
  let q = supabase
    .from("payments")
    .select("id, paid_at, amount, method, reference, voided_at, order:orders(id, order_number, customer_name, customer:customers(name))", { count: "exact" })
    .eq("business_id", businessId)
    .order("paid_at", { ascending: false })
    .range(p.from, p.to);
  if (method !== "all") q = q.eq("method", method);
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudieron cargar los pagos");
  return { rows: (data ?? []).map((r) => ({ ...r, order: r.order ? withCustomer(r.order) : r.order })), total: count ?? 0 };
}

export async function listReceivables(businessId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("order_balances")
    .select("order_id, order_number, order_status, total, paid, balance, payment_status, customer_id, customer_name")
    .eq("business_id", businessId)
    .neq("order_status", "cancelled")
    .gt("balance", 0)
    .order("order_number");
  const ids = [...new Set((data ?? []).map((r) => r.customer_id).filter((x): x is string => !!x))];
  const { data: customers } = ids.length ? await supabase.from("customers").select("id, name").in("id", ids) : { data: [] as { id: string; name: string }[] };
  const name = new Map((customers ?? []).map((c) => [c.id, c.name]));
  return (data ?? []).map((r) => ({ ...r, customer: r.customer_id ? name.get(r.customer_id) ?? "" : r.customer_name ?? "Sin cliente", balance: Number(r.balance ?? 0), total: Number(r.total ?? 0) }));
}
