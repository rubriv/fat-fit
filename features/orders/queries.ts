import "server-only";
import { withCustomer } from "@/lib/domain/customers";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern, type ListParams } from "@/lib/list-params";
import type { Unit } from "@/lib/domain/units";
import type { OrderStatus } from "./schemas";

export async function listOrders(businessId: string, p: ListParams, status: OrderStatus | "open" | "all") {
  const supabase = await createClient();
  let q = supabase
    .from("orders")
    .select("id, order_number, status, delivery_at, created_at, customer_name, customer:customers(name)", { count: "exact" })
    .eq("business_id", businessId)
    .range(p.from, p.to);
  q = status === "open" ? q.in("status", ["pending", "produced"]).order("delivery_at", { ascending: true, nullsFirst: false }) : q.order("created_at", { ascending: false });
  if (status !== "open" && status !== "all") q = q.eq("status", status);
  if (p.q) {
    const n = Number.parseInt(p.q.replace("#", ""), 10);
    const { data: cs } = await supabase.from("customers").select("id").eq("business_id", businessId).ilike("name", ilikePattern(p.q));
    const ids = (cs ?? []).map((c) => c.id);
    const ors = [...(Number.isFinite(n) ? [`order_number.eq.${n}`] : []), ...(ids.length ? [`customer_id.in.(${ids.join(",")})`] : []), `customer_name.ilike.${ilikePattern(p.q)}`];
    q = q.or(ors.join(","));
  }
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudieron cargar los pedidos");
  const ids = data.map((o) => o.id);
  const { data: balances } = ids.length
    ? await supabase.from("order_balances").select("order_id, total, payment_status").in("order_id", ids)
    : { data: [] as { order_id: string | null; total: number | null; payment_status: "unpaid" | "partial" | "paid" | null }[] };
  const balOf = new Map((balances ?? []).map((t) => [t.order_id, t]));
  return {
    rows: data.map(withCustomer).map((o) => ({ ...o, total: Number(balOf.get(o.id)?.total ?? 0), payment_status: balOf.get(o.id)?.payment_status ?? "unpaid" })),
    total: count ?? 0,
  };
}

export async function listCustomerOptions(businessId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("customers").select("id, name").eq("business_id", businessId).eq("is_active", true).order("name");
  return data ?? [];
}

export async function listVariantOptions(businessId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("product_variants")
    .select("id, name, price, units_per_variant, product:products!inner(id, name, is_active)")
    .eq("business_id", businessId)
    .eq("is_active", true)
    .eq("product.is_active", true);
  return (data ?? [])
    .map((v) => ({ id: v.id, label: `${v.product?.name} · ${v.name}`, price: Number(v.price), product_id: v.product?.id ?? "" }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}

type Need = { ingredient_id: string; name: string; unit: Unit; required: number; available: number; shortage: number };

export async function getOrder(businessId: string, id: string) {
  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("*, customer:customers(id, name, phone)")
    .eq("business_id", businessId)
    .eq("id", id)
    .maybeSingle();
  if (!order) notFound();
  // Occasional customers have only a name: show it wherever the customer is shown.
  type Customer = { id: string; name: string; phone: string | null };
  const customer: Customer | null = order.customer ?? (order.customer_name ? { id: "", name: order.customer_name, phone: null } : null);
  const [{ data: items }, { data: totals }, { data: fulfillments }] = await Promise.all([
    supabase.from("order_items").select("*, variant:product_variants(name, product:products(name, unit_label))").eq("order_id", id).order("id"),
    supabase.from("order_totals").select("subtotal, discount, total, cost").eq("order_id", id).maybeSingle(),
    supabase.from("order_fulfillments").select("product_id, from_stock_qty, produced_qty, batch_id, cost, batch:production_batches(batch_number, status)").eq("order_id", id),
  ]);
  return { order: { ...order, customer }, items: items ?? [], totals, fulfillments: fulfillments ?? [] };
}

/** What producing this order needs: finished goods used first, then ingredients for the rest, plus packaging. */
export async function getProductionNeeds(orderId: string) {
  const supabase = await createClient();
  const { data: items } = await supabase.from("order_items").select("product_id, product_units, variant_id, quantity, variant:product_variants(product:products(name))").eq("order_id", orderId);
  if (!items?.length) return { products: [], ingredients: [] as Need[] };
  const units = new Map<string, { name: string; units: number }>();
  for (const i of items) {
    const cur = units.get(i.product_id) ?? { name: i.variant?.product?.name ?? "", units: 0 };
    cur.units += Number(i.product_units ?? 0);
    units.set(i.product_id, cur);
  }
  const productIds = [...units.keys()];
  const [{ data: fg }, { data: packaging }] = await Promise.all([
    supabase.from("finished_goods_stock").select("product_id, quantity").in("product_id", productIds),
    supabase.from("variant_packaging").select("variant_id, quantity, ingredient:ingredients(id, name, base_unit)").in("variant_id", items.map((i) => i.variant_id)),
  ]);
  const fgOf = new Map((fg ?? []).map((f) => [f.product_id, Math.max(0, Number(f.quantity ?? 0))]));
  const products = productIds.map((pid) => {
    const u = units.get(pid)!;
    const fromStock = Math.min(u.units, fgOf.get(pid) ?? 0);
    return { product_id: pid, name: u.name, units: u.units, inStock: fgOf.get(pid) ?? 0, fromStock, toProduce: Math.round((u.units - fromStock) * 10_000) / 10_000 };
  });

  const needs = new Map<string, Need>();
  const add = (n: Omit<Need, "available" | "shortage">) => {
    const cur = needs.get(n.ingredient_id);
    if (cur) cur.required += n.required;
    else needs.set(n.ingredient_id, { ...n, available: 0, shortage: 0 });
  };
  const previews = await Promise.all(
    products.filter((p) => p.toProduce > 0).map((p) => supabase.schema("app").rpc("preview_production", { p_product: p.product_id, p_qty: p.toProduce })),
  );
  for (const { data } of previews) for (const r of data ?? []) add({ ingredient_id: r.ingredient_id, name: r.name, unit: r.unit as Unit, required: Number(r.required) });
  for (const pk of packaging ?? []) {
    const qty = items.filter((i) => i.variant_id === pk.variant_id).reduce((s, i) => s + Number(i.quantity), 0);
    if (pk.ingredient) add({ ingredient_id: pk.ingredient.id, name: pk.ingredient.name, unit: pk.ingredient.base_unit as Unit, required: Number(pk.quantity) * qty });
  }
  const ids = [...needs.keys()];
  if (ids.length) {
    const { data: stock } = await supabase.from("ingredient_stock").select("ingredient_id, quantity").in("ingredient_id", ids);
    for (const s of stock ?? []) {
      const n = needs.get(s.ingredient_id as string);
      if (n) n.available = Number(s.quantity ?? 0);
    }
  }
  const ingredients = [...needs.values()].map((n) => ({ ...n, required: Math.round(n.required * 10_000) / 10_000, shortage: Math.max(0, Math.round((n.required - n.available) * 10_000) / 10_000) }));
  return { products, ingredients: ingredients.sort((a, b) => a.name.localeCompare(b.name, "es")) };
}
