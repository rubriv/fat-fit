import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern, type ListParams } from "@/lib/list-params";

export async function listIngredients(businessId: string, p: ListParams) {
  const supabase = await createClient();
  let q = supabase
    .from("ingredients")
    .select("id, name, kind, base_unit, min_stock, is_active, reference_unit_cost, category:categories(name)", { count: "exact" })
    .eq("business_id", businessId)
    .order("name")
    .range(p.from, p.to);
  if (p.q) q = q.ilike("name", ilikePattern(p.q));
  if (p.status !== "all") q = q.eq("is_active", p.status === "active");
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudieron cargar los ingredientes");

  const ids = data.map((r) => r.id);
  const stock = new Map<string, { quantity: number; is_low_stock: boolean }>();
  if (ids.length) {
    const { data: s } = await supabase.from("ingredient_stock").select("ingredient_id, quantity, is_low_stock").in("ingredient_id", ids);
    for (const r of s ?? []) if (r.ingredient_id) stock.set(r.ingredient_id, { quantity: Number(r.quantity ?? 0), is_low_stock: Boolean(r.is_low_stock) });
  }
  return { rows: data.map((r) => ({ ...r, stock: stock.get(r.id) ?? { quantity: 0, is_low_stock: Number(r.min_stock) > 0 } })), total: count ?? 0 };
}

export async function getIngredient(businessId: string, id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("ingredients").select("*").eq("business_id", businessId).eq("id", id).maybeSingle();
  if (error || !data) notFound();
  const [{ data: stock }, { count: used }, { data: offers }] = await Promise.all([
    supabase.from("ingredient_stock").select("quantity, is_low_stock").eq("ingredient_id", id).maybeSingle(),
    supabase.from("recipe_items").select("id", { count: "exact", head: true }).eq("ingredient_id", id),
    supabase.from("supplier_ingredient_latest_price").select("*").eq("ingredient_id", id).order("base_unit_cost"),
  ]);
  const { count: movements } = await supabase.from("inventory_movements").select("id", { count: "exact", head: true }).eq("ingredient_id", id);
  const supplierIds = [...new Set((offers ?? []).map((o) => o.supplier_id).filter((x): x is string => !!x))];
  const { data: suppliers } = supplierIds.length
    ? await supabase.from("suppliers").select("id, name").in("id", supplierIds)
    : { data: [] as { id: string; name: string }[] };
  const supplierName = new Map((suppliers ?? []).map((s) => [s.id, s.name]));
  return {
    ingredient: data,
    stock: Number(stock?.quantity ?? 0),
    isLow: Boolean(stock?.is_low_stock),
    unitLocked: (used ?? 0) > 0 || (movements ?? 0) > 0,
    offers: (offers ?? []).map((o) => ({ ...o, supplier_name: o.supplier_id ? supplierName.get(o.supplier_id) ?? "" : "" })),
  };
}

export async function listIngredientOptions(businessId: string, kind?: "ingredient" | "packaging") {
  const supabase = await createClient();
  let q = supabase.from("ingredients").select("id, name, base_unit, kind").eq("business_id", businessId).eq("is_active", true).order("name");
  if (kind) q = q.eq("kind", kind);
  const { data } = await q;
  return data ?? [];
}
