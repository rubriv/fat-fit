import { z } from "zod";
import { money, optionalText, optionalUuid, quantity } from "@/lib/zod-helpers";

const optionalLocalDateTime = z
  .preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Fecha no válida").optional())
  .transform((v) => v ?? null);

export const orderHeaderSchema = z.object({
  customer_id: optionalUuid,
  delivery_at: optionalLocalDateTime,
  discount: money("El descuento").default(0),
  notes: optionalText(1000),
});

/** After production only notes and delivery date can change. */
export const orderLateHeaderSchema = orderHeaderSchema.pick({ delivery_at: true, notes: true });

export const orderItemSchema = z
  .object({
    variant_id: z.uuid("Elige una presentación"),
    quantity: quantity("La cantidad"),
    unit_price: money("El precio"),
    discount: money("El descuento").default(0),
  })
  .refine((v) => v.quantity * v.unit_price - v.discount >= 0, { path: ["discount"], message: "El descuento es mayor que el importe" });

const yesNo = z.preprocess((v) => (v === undefined || v === "" ? undefined : v), z.enum(["yes", "no"]).optional()).transform((v) => (v === undefined ? null : v === "yes"));

export const cancelOrderSchema = z.object({
  reason: z.string({ message: "Escribe el motivo" }).trim().min(3, "Escribe el motivo").max(300),
  return_ingredients: yesNo,
  return_finished_goods: yesNo,
});

export type OrderStatus = "pending" | "produced" | "delivered" | "cancelled";
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = { pending: "Pendiente", produced: "Producido", delivered: "Entregado", cancelled: "Cancelado" };
export const ORDER_STATUS_VARIANT = { pending: "warning", produced: "default", delivered: "success", cancelled: "muted" } as const;

export function parseOrderStatus(v: string | string[] | undefined): OrderStatus | "open" | "all" {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "pending" || s === "produced" || s === "delivered" || s === "cancelled" || s === "all" ? s : "open";
}
