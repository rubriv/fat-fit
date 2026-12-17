// Mirrors public.unit_dimension_of / unit_factor / convert_qty in SQL (0001).
// The database is the source of truth; this copy is for instant UI feedback.

export const UNITS = ["g", "kg", "ml", "l", "pcs"] as const;
export type Unit = (typeof UNITS)[number];
export type Dimension = "mass" | "volume" | "count";

const DIMENSION: Record<Unit, Dimension> = { g: "mass", kg: "mass", ml: "volume", l: "volume", pcs: "count" };
const FACTOR: Record<Unit, number> = { g: 1, kg: 1000, ml: 1, l: 1000, pcs: 1 };

export const UNIT_LABELS: Record<Unit, string> = { g: "g", kg: "kg", ml: "ml", l: "L", pcs: "pzas" };

export function dimensionOf(unit: Unit): Dimension {
  return DIMENSION[unit];
}

export function areCompatible(a: Unit, b: Unit): boolean {
  return DIMENSION[a] === DIMENSION[b];
}

export function compatibleUnits(unit: Unit): Unit[] {
  return UNITS.filter((u) => areCompatible(u, unit));
}

export class IncompatibleUnitsError extends Error {
  constructor(from: Unit, to: Unit) {
    super(`No se puede convertir ${UNIT_LABELS[from]} a ${UNIT_LABELS[to]}`);
    this.name = "IncompatibleUnitsError";
  }
}

export function convertQty(qty: number, from: Unit, to: Unit): number {
  if (!areCompatible(from, to)) throw new IncompatibleUnitsError(from, to);
  // round to 4 decimals like numeric(14,4)
  return Math.round(((qty * FACTOR[from]) / FACTOR[to]) * 10_000) / 10_000;
}

/** Human-friendly quantity: 1500 g -> "1.5 kg", 250 g -> "250 g". */
export function formatQty(qty: number, unit: Unit, locale = "es-MX"): string {
  let value = qty;
  let u: Unit = unit;
  if ((unit === "g" || unit === "ml") && Math.abs(qty) >= 1000) {
    value = qty / 1000;
    u = unit === "g" ? "kg" : "l";
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(value)} ${UNIT_LABELS[u]}`;
}
