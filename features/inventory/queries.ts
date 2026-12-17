import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern, type ListParams } from "@/lib/list-params";
import type { Unit } from "@/lib/domain/units";
import { EXPIRY_WARNING_DAYS, type StockFilter } from "./schemas";

export async function inventoryAlerts(businessId: string) {
  const supabase = await createClient();
  const [{ data: low }, { data: expiring }] = await Promise.all([
    supabase.from("ingredient_stock").select("ingredient_id, name, quantity, min_stock, base_unit").eq("business_id", businessId).eq("is_active", true).eq("is_low_stock", true).gt("min_stock", 0).order("name"),
    supabase.from("expiring_lots").select("lot_id, ingredient_id, ingredient_name, quantity, expires_on, days_left, lot_code").eq("business_id", businessId).lte("days_left", EXPIRY_WARNING_DAYS).order("expires_on"),
  ]);
  return {
    low: (low ?? []).map((r) => ({ ...r, quantity: Number(r.quantity ?? 0), min_stock: Number(r.min_stock), base_unit: r.base_unit as Unit })),
    expiring: (expiring ?? []).map((r) => ({ ...r, quantity: Number(r.quantity ?? 0), days_left: Number(r.days_left ?? 0) })),
  };
}

export async function listStock(businessId: string, p: ListParams, filter: StockFilter) {
  const supabase = await createClient();
  let q = supabase
    .from("ingredient_stock")
    .select("ingredient_id, name, kind, base_unit, min_stock, quantity, is_low_stock", { count: "exact" })
    .eq("business_id", businessId)
    .eq("is_active", true)
    .order("name")
    .range(p.from, p.to);
  if (p.q) q = q.ilike("name", ilikePattern(p.q));
  if (filter === "low") q = q.eq("is_low_stock", true).gt("min_stock", 0);
  if (filter === "expiring") {
    const { data: ids } = await supabase.from("expiring_lots").select("ingredient_id").eq("business_id", businessId).lte("days_left", EXPIRY_WARNING_DAYS);
    const list = [...new Set((ids ?? []).map((r) => r.ingredient_id))];
    q = list.length ? q.in("ingredient_id", list) : q.eq("ingredient_id", "00000000-0000-0000-0000-000000000000");
  }
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudo cargar el inventario");
  return {
    rows: (data ?? []).map((r) => ({ ...r, quantity: Number(r.quantity ?? 0), min_stock: Number(r.min_stock), base_unit: r.base_unit as Unit })),
    total: count ?? 0,
  };
}

export const MOVEMENTS_PAGE = 25;

export async function getIngredientInventory(businessId: string, id: string, page: number) {
  const supabase = await createClient();
  const { data: ingredient } = await supabase
    .from("ingredient_stock")
    .select("ingredient_id, name, kind, base_unit, min_stock, quantity, is_low_stock")
    .eq("business_id", businessId)
    .eq("ingredient_id", id)
    .maybeSingle();
  if (!ingredient) notFound();
  const from = (page - 1) * MOVEMENTS_PAGE;
  const [{ data: lots }, { data: movements, count }, { data: cost }] = await Promise.all([
    supabase.from("inventory_lot_stock").select("lot_id, lot_code, received_at, expires_on, unit_cost, quantity").eq("ingredient_id", id).gt("quantity", 0).order("expires_on", { ascending: true, nullsFirst: false }).order("received_at"),
    supabase
      .from("inventory_movements")
      .select("id, movement_type, quantity, unit_cost, reason, source_type, source_id, occurred_at, lot_id, reverses_movement_id", { count: "exact" })
      .eq("ingredient_id", id)
      .order("occurred_at", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, from + MOVEMENTS_PAGE - 1),
    supabase.from("ingredient_current_cost").select("unit_cost, cost_source").eq("ingredient_id", id).maybeSingle(),
  ]);
  const stockValue = (lots ?? []).reduce((s, l) => s + Number(l.quantity ?? 0) * Number(l.unit_cost), 0);
  return {
    ingredient: { ...ingredient, id: ingredient.ingredient_id as string, quantity: Number(ingredient.quantity ?? 0), min_stock: Number(ingredient.min_stock), base_unit: ingredient.base_unit as Unit },
    lots: (lots ?? []).map((l) => ({ ...l, quantity: Number(l.quantity ?? 0), unit_cost: Number(l.unit_cost) })),
    movements: movements ?? [],
    totalMovements: count ?? 0,
    stockValue,
    currentCost: cost?.unit_cost != null ? Number(cost.unit_cost) : null,
  };
}
