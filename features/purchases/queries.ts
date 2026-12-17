import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern, type ListParams } from "@/lib/list-params";
import type { Unit } from "@/lib/domain/units";

export type PurchaseStatusFilter = "pending" | "received" | "cancelled" | "all";

export function parsePurchaseStatus(v: string | string[] | undefined): PurchaseStatusFilter {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "pending" || s === "received" || s === "cancelled" ? s : "all";
}

export async function listPurchases(businessId: string, p: ListParams, status: PurchaseStatusFilter) {
  const supabase = await createClient();
  let supplierIds: string[] | null = null;
  if (p.q) {
    const { data } = await supabase.from("suppliers").select("id").eq("business_id", businessId).ilike("name", ilikePattern(p.q));
    supplierIds = (data ?? []).map((s) => s.id);
  }
  let q = supabase
    .from("purchases")
    .select("id, purchase_date, reference, status, supplier:suppliers(name)", { count: "exact" })
    .eq("business_id", businessId)
    .order("purchase_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(p.from, p.to);
  if (status !== "all") q = q.eq("status", status);
  if (supplierIds) q = supplierIds.length ? q.or(`supplier_id.in.(${supplierIds.join(",")}),reference.ilike.${ilikePattern(p.q)}`) : q.ilike("reference", ilikePattern(p.q));
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudieron cargar las compras");
  const ids = data.map((r) => r.id);
  const { data: totals } = ids.length
    ? await supabase.from("purchase_totals").select("purchase_id, total").in("purchase_id", ids)
    : { data: [] as { purchase_id: string | null; total: number | null }[] };
  const totalOf = new Map((totals ?? []).map((t) => [t.purchase_id, Number(t.total ?? 0)]));
  return { rows: data.map((r) => ({ ...r, total: totalOf.get(r.id) ?? 0 })), total: count ?? 0 };
}

export async function getPurchase(businessId: string, id: string) {
  const supabase = await createClient();
  const { data: purchase } = await supabase
    .from("purchases")
    .select("*, supplier:suppliers(id, name)")
    .eq("business_id", businessId)
    .eq("id", id)
    .maybeSingle();
  if (!purchase) notFound();
  const [{ data: items }, { data: offers }, { data: ingredients }] = await Promise.all([
    supabase
      .from("purchase_items")
      .select("*, ingredient:ingredients(name, base_unit)")
      .eq("purchase_id", id)
      .order("id"),
    supabase.from("supplier_ingredient_latest_price").select("supplier_ingredient_id, ingredient_id, presentation, package_qty, purchase_unit, package_price").eq("supplier_id", purchase.supplier_id),
    supabase.from("ingredients").select("id, name, base_unit").eq("business_id", businessId).eq("is_active", true).order("name"),
  ]);
  const itemIds = (items ?? []).map((i) => i.id);
  const { data: realLots } = purchase.status === "received" && itemIds.length
    ? await supabase.from("inventory_lots").select("id, purchase_item_id, unit_cost").in("purchase_item_id", itemIds)
    : { data: [] as { id: string; purchase_item_id: string | null; unit_cost: number }[] };
  const ingredientName = new Map((ingredients ?? []).map((i) => [i.id, i.name]));
  return {
    purchase,
    items: items ?? [],
    offers: (offers ?? [])
      .filter((o) => o.supplier_ingredient_id && o.ingredient_id)
      .map((o) => ({
        id: o.supplier_ingredient_id as string,
        ingredient_id: o.ingredient_id as string,
        label: `${ingredientName.get(o.ingredient_id as string) ?? "?"} · ${o.presentation}`,
        package_qty: Number(o.package_qty),
        purchase_unit: o.purchase_unit as Unit,
        package_price: Number(o.package_price),
        presentation: o.presentation as string,
      })),
    ingredients: (ingredients ?? []) as { id: string; name: string; base_unit: Unit }[],
    lotCost: new Map((realLots ?? []).map((l) => [l.purchase_item_id as string, Number(l.unit_cost)])),
  };
}

export async function listSupplierOptions(businessId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("suppliers").select("id, name").eq("business_id", businessId).eq("is_active", true).order("name");
  return data ?? [];
}
