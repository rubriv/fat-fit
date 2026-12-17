// Recipe costing. Mirrors public.recipe_version_costs / variant_costs (0003)
// so the editor can show live numbers; reports read the database views and,
// for real costs, the production snapshots.

export type CostedItem = {
  ingredientId: string;
  /** quantity in the ingredient base unit for one full batch (yield) */
  quantityBase: number;
  /** cost per base unit, null when unknown */
  unitCost: number | null;
};

export type RecipeCost = {
  batchCost: number;
  unitCost: number;
  missingCosts: string[]; // ingredient ids without a cost
  lines: { ingredientId: string; cost: number; share: number }[];
};

const round = (n: number, d = 6) => Math.round(n * 10 ** d) / 10 ** d;

export function costRecipe(items: CostedItem[], yieldQty: number): RecipeCost {
  if (!(yieldQty > 0)) throw new Error("yield must be > 0");
  const lines = items.map((i) => ({ ingredientId: i.ingredientId, cost: i.quantityBase * (i.unitCost ?? 0) }));
  const batchCost = lines.reduce((s, l) => s + l.cost, 0);
  return {
    batchCost: round(batchCost, 4),
    unitCost: round(batchCost / yieldQty),
    missingCosts: items.filter((i) => i.unitCost === null).map((i) => i.ingredientId),
    lines: lines.map((l) => ({ ...l, cost: round(l.cost, 4), share: batchCost > 0 ? l.cost / batchCost : 0 })),
  };
}

export type VariantCost = { productCost: number; packagingCost: number; totalCost: number; margin: number; marginPct: number | null };

export function costVariant(unitCost: number, unitsPerVariant: number, packagingCost: number, price: number): VariantCost {
  const productCost = unitCost * unitsPerVariant;
  const totalCost = productCost + packagingCost;
  const margin = price - totalCost;
  return {
    productCost: round(productCost, 4),
    packagingCost: round(packagingCost, 4),
    totalCost: round(totalCost, 4),
    margin: round(margin, 4),
    marginPct: price > 0 ? round(margin / price, 4) : null,
  };
}

/** Ingredients needed to make `qty` units with a recipe of `yieldQty` (same rounding as SQL: 4 decimals). */
export function scaleRecipe<T extends { quantityBase: number }>(items: T[], yieldQty: number, qty: number): (T & { required: number })[] {
  if (!(yieldQty > 0)) throw new Error("yield must be > 0");
  return items.map((i) => ({ ...i, required: Math.round(((i.quantityBase * qty) / yieldQty) * 10_000) / 10_000 }));
}

/** Percentage change between two costs, null when there is no baseline. */
export function costChange(previous: number | null | undefined, current: number): number | null {
  if (previous === null || previous === undefined || previous === 0) return null;
  return (current - previous) / previous;
}
