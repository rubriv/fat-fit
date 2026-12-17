import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern, type ListParams } from "@/lib/list-params";

export async function listSuppliers(businessId: string, p: ListParams) {
  const supabase = await createClient();
  let q = supabase
    .from("suppliers")
    .select("id, name, contact_person, phone, email, is_active", { count: "exact" })
    .eq("business_id", businessId)
    .order("name")
    .range(p.from, p.to);
  if (p.q) {
    const pat = ilikePattern(p.q);
    q = q.or(`name.ilike.${pat},contact_person.ilike.${pat},legal_name.ilike.${pat}`);
  }
  if (p.status !== "all") q = q.eq("is_active", p.status === "active");
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudieron cargar los proveedores");
  return { rows: data, total: count ?? 0 };
}

export async function getSupplier(businessId: string, id: string) {
  const supabase = await createClient();
  const { data: supplier } = await supabase.from("suppliers").select("*").eq("business_id", businessId).eq("id", id).maybeSingle();
  if (!supplier) notFound();

  const { data: presentations } = await supabase
    .from("supplier_ingredients")
    .select("id, presentation, package_qty, purchase_unit, supplier_code, is_active, ingredient:ingredients(id, name, base_unit)")
    .eq("supplier_id", id)
    .order("presentation");

  const ids = (presentations ?? []).map((p) => p.id);
  type PriceRow = { id: string; supplier_ingredient_id: string; package_price: number; base_unit_cost: number; source: "manual" | "purchase"; recorded_at: string };
  let prices: PriceRow[] = [];
  if (ids.length) {
    const { data } = await supabase
      .from("supplier_prices")
      .select("id, supplier_ingredient_id, package_price, base_unit_cost, source, recorded_at")
      .in("supplier_ingredient_id", ids)
      .order("recorded_at", { ascending: false });
    prices = data ?? [];
  }

  const history = new Map<string, PriceRow[]>();
  for (const pr of prices) {
    const list = history.get(pr.supplier_ingredient_id) ?? [];
    list.push(pr);
    history.set(pr.supplier_ingredient_id, list);
  }
  return {
    supplier,
    presentations: (presentations ?? []).map((p) => ({ ...p, prices: history.get(p.id) ?? [] })),
  };
}
