import { z } from "zod";
import { UNITS } from "@/lib/domain/units";
import { optionalUuid, quantity } from "@/lib/zod-helpers";

export const MOVEMENT_LABEL: Record<string, string> = {
  purchase_receipt: "Compra recibida",
  production_consumption: "Producción",
  packaging_consumption: "Empaque de pedido",
  adjustment_in: "Ajuste (entrada)",
  adjustment_out: "Ajuste (salida)",
  waste: "Merma",
  return_to_supplier: "Devolución a proveedor",
  reversal: "Reversa",
  other_in: "Otra entrada",
  other_out: "Otra salida",
};

export const ADJUSTMENT_TYPES = [
  { value: "adjustment_in", label: "Ajuste por conteo: sumar", direction: "in" },
  { value: "adjustment_out", label: "Ajuste por conteo: restar", direction: "out" },
  { value: "waste", label: "Merma (se echó a perder, caducó, se cayó)", direction: "out" },
  { value: "return_to_supplier", label: "Devolución a proveedor", direction: "out" },
  { value: "other_in", label: "Otra entrada", direction: "in" },
  { value: "other_out", label: "Otra salida", direction: "out" },
] as const;

const optionalDate = z
  .preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida").optional())
  .transform((v) => v ?? null);

const optionalCost = z
  .preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v.replace(/,/g, "."))) : v),
    z.number({ error: "Escribe un número válido" }).min(0, "No puede ser menor a 0").optional(),
  )
  .transform((v) => v ?? null);

export const adjustmentSchema = z.object({
  type: z.enum(["adjustment_in", "adjustment_out", "waste", "return_to_supplier", "other_in", "other_out"], { message: "Elige el tipo" }),
  quantity: quantity("La cantidad"),
  unit: z.enum(UNITS, { message: "Elige una unidad" }),
  reason: z.string({ message: "Escribe el motivo" }).trim().min(3, "Escribe el motivo").max(300),
  lot_id: optionalUuid,
  expires_on: optionalDate,
  unit_cost: optionalCost,
});

export type StockFilter = "all" | "low" | "expiring";
export function parseStockFilter(v: string | string[] | undefined): StockFilter {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "low" || s === "expiring" ? s : "all";
}

/** Lots expiring within this many days are flagged. */
export const EXPIRY_WARNING_DAYS = 7;
