import { z } from "zod";
import { UNITS } from "@/lib/domain/units";
import { money, optionalText, optionalUuid, quantity } from "@/lib/zod-helpers";

const isoDate = z.string({ message: "Elige una fecha" }).regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida");
const optionalDate = z.preprocess((v) => (v === "" ? undefined : v), isoDate.optional()).transform((v) => v ?? null);

export const purchaseHeaderSchema = z.object({
  purchase_date: isoDate,
  reference: optionalText(60),
  discount: money("El descuento").default(0),
  notes: optionalText(1000),
});

export const newPurchaseSchema = purchaseHeaderSchema.extend({
  supplier_id: z.uuid("Elige un proveedor"),
});

export const TAX_RATES = [
  { value: "0", label: "Sin IVA" },
  { value: "0.08", label: "IVA 8%" },
  { value: "0.16", label: "IVA 16%" },
] as const;

export const purchaseItemSchema = z.object({
  ingredient_id: z.uuid("Elige un ingrediente"),
  supplier_ingredient_id: optionalUuid,
  presentation: optionalText(120),
  package_qty: quantity("El contenido"),
  purchase_unit: z.enum(UNITS, { message: "Elige una unidad" }),
  packages: quantity("La cantidad"),
  package_price: money("El precio"),
  discount: money("El descuento").default(0),
  tax_rate: z.enum(["0", "0.08", "0.16"], { message: "Elige el IVA" }).transform(Number),
  lot_code: optionalText(60),
  expires_on: optionalDate,
}).refine((v) => v.packages * v.package_price - v.discount >= 0, { path: ["discount"], message: "El descuento es mayor que el importe" });

export const cancelSchema = z.object({ reason: z.string({ message: "Escribe el motivo" }).trim().min(3, "Escribe el motivo").max(300) });

export const PURCHASE_STATUS_LABEL = { pending: "Pendiente", received: "Recibida", cancelled: "Cancelada" } as const;
export const PURCHASE_STATUS_VARIANT = { pending: "warning", received: "success", cancelled: "muted" } as const;
