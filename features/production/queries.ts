import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Unit } from "@/lib/domain/units";

export const BATCHES_PAGE = 20;

export async function getProductionOverview(businessId: string, page: number) {
  const supabase = await createClient();
  const from = (page - 1) * BATCHES_PAGE;
  const [{ data: stock }, { data: batches, count }, { data: producible }] = await Promise.all([
    supabase.from("finished_goods_stock").select("product_id, name, quantity").eq("business_id", businessId).neq("quantity", 0).order("name"),
    supabase
      .from("production_batches")
      .select("id, batch_number, mode, status, planned_qty, produced_qty, waste_qty, ingredient_cost, unit_cost, produced_at, order_id, product:products(name, unit_label)", { count: "exact" })
      .eq("business_id", businessId)
      .order("produced_at", { ascending: false })
      .range(from, from + BATCHES_PAGE - 1),
    supabase.from("recipe_version_costs").select("product_id, yield_qty").eq("business_id", businessId).eq("status", "active"),
  ]);
  const productIds = (producible ?? []).map((p) => p.product_id);
  const { data: products } = productIds.length
    ? await supabase.from("products").select("id, name, unit_label").in("id", productIds).eq("is_active", true).order("name")
    : { data: [] as { id: string; name: string; unit_label: string }[] };
  const yieldOf = new Map((producible ?? []).map((p) => [p.product_id, Number(p.yield_qty)]));
  return {
    stock: (stock ?? []).map((s) => ({ ...s, quantity: Number(s.quantity ?? 0) })),
    batches: batches ?? [],
    totalBatches: count ?? 0,
    products: (products ?? []).map((p) => ({ ...p, yield_qty: yieldOf.get(p.id) ?? 0 })),
  };
}

export async function previewProduction(productId: string, qty: number) {
  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("preview_production", { p_product: productId, p_qty: qty });
  if (error) return [];
  return (data ?? []).map((r) => ({ ...r, unit: r.unit as Unit, required: Number(r.required), available: Number(r.available), shortage: Number(r.shortage) }));
}

export async function getBatch(businessId: string, id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("production_batches")
    .select("*, product:products(id, name, unit_label), order:orders(id, order_number)")
    .eq("business_id", businessId)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const { data: fg } = await supabase.from("finished_goods_movements").select("quantity").eq("batch_id", id);
  const remaining = (fg ?? []).reduce((s, m) => s + Number(m.quantity), 0);
  const snapshot = (data.recipe_snapshot ?? {}) as { version_no?: number; yield_qty?: number; items?: { ingredient_id: string; name: string; unit: Unit; consumed: number; cost: number }[] };
  return { batch: data, remaining, snapshot };
}
