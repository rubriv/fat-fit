import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Unit } from "@/lib/domain/units";

export type RecipeItemRow = {
  id: string;
  ingredient_id: string;
  quantity: number;
  unit: Unit;
  quantity_base: number;
  ingredient: { name: string; base_unit: Unit } | null;
};

export async function getRecipePage(businessId: string, productId: string) {
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("id, name, unit_label")
    .eq("business_id", businessId)
    .eq("id", productId)
    .maybeSingle();
  if (!product) notFound();

  const { data: recipe } = await supabase.from("recipes").select("id").eq("product_id", productId).maybeSingle();

  const versions = recipe
    ? (
        await supabase
          .from("recipe_versions")
          .select("id, version_no, status, yield_qty, notes, created_at, activated_at, based_on_id")
          .eq("recipe_id", recipe.id)
          .order("version_no", { ascending: false })
      ).data ?? []
    : [];

  const versionIds = versions.map((v) => v.id);
  const items: (RecipeItemRow & { recipe_version_id: string })[] = versionIds.length
    ? ((
        await supabase
          .from("recipe_items")
          .select("id, recipe_version_id, ingredient_id, quantity, unit, quantity_base, ingredient:ingredients(name, base_unit)")
          .in("recipe_version_id", versionIds)
      ).data ?? [])
    : [];

  const ingredientIds = [...new Set(items.map((i) => i.ingredient_id))];
  const [{ data: cheapest }, { data: stock }, { data: variants }, { data: ingredientOptions }, { data: currentCost }] = await Promise.all([
    ingredientIds.length
      ? supabase.from("ingredient_cheapest_supplier").select("ingredient_id, base_unit_cost, supplier_id, presentation").in("ingredient_id", ingredientIds)
      : Promise.resolve({ data: [] as { ingredient_id: string | null; base_unit_cost: number | null; supplier_id: string | null; presentation: string | null }[] }),
    ingredientIds.length
      ? supabase.from("ingredient_stock").select("ingredient_id, quantity").in("ingredient_id", ingredientIds)
      : Promise.resolve({ data: [] as { ingredient_id: string | null; quantity: number | null }[] }),
    supabase.from("variant_costs").select("variant_id, name, units_per_variant, price, packaging_cost").eq("product_id", productId),
    supabase.from("ingredients").select("id, name, base_unit").eq("business_id", businessId).eq("is_active", true).eq("kind", "ingredient").order("name"),
    ingredientIds.length
      ? supabase.from("ingredient_current_cost").select("ingredient_id, unit_cost, cost_source").in("ingredient_id", ingredientIds)
      : Promise.resolve({ data: [] as { ingredient_id: string | null; unit_cost: number | null; cost_source: string | null }[] }),
  ]);

  const supplierIds = [...new Set((cheapest ?? []).map((c) => c.supplier_id).filter((x): x is string => !!x))];
  const { data: suppliers } = supplierIds.length
    ? await supabase.from("suppliers").select("id, name").in("id", supplierIds)
    : { data: [] as { id: string; name: string }[] };
  const supplierName = new Map((suppliers ?? []).map((s) => [s.id, s.name]));

  return {
    product,
    versions: versions.map((v) => ({ ...v, items: items.filter((i) => i.recipe_version_id === v.id) })),
    cheapest: new Map(
      (cheapest ?? [])
        .filter((c) => c.ingredient_id && c.base_unit_cost !== null)
        .map((c) => [c.ingredient_id as string, { cost: Number(c.base_unit_cost), supplier: c.supplier_id ? supplierName.get(c.supplier_id) ?? "" : "", presentation: c.presentation ?? "" }]),
    ),
    currentCost: new Map(
      (currentCost ?? []).filter((c) => c.ingredient_id && c.unit_cost !== null).map((c) => [c.ingredient_id as string, { cost: Number(c.unit_cost), source: c.cost_source }]),
    ),
    stock: new Map((stock ?? []).map((s) => [s.ingredient_id as string, Number(s.quantity ?? 0)])),
    variants: (variants ?? []).filter((v) => v.variant_id).sort((a, b) => Number(a.units_per_variant) - Number(b.units_per_variant)),
    ingredientOptions: (ingredientOptions ?? []) as { id: string; name: string; base_unit: Unit }[],
  };
}

/** Compact summary for the product page card. */
export async function getActiveRecipeSummary(productId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("recipe_version_costs")
    .select("version_no, yield_qty, batch_cost, unit_cost, has_missing_costs")
    .eq("product_id", productId)
    .eq("status", "active")
    .maybeSingle();
  return data;
}
