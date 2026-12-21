import { z } from "zod";
import { money, optionalText, optionalUuid, quantity } from "@/lib/zod-helpers";

const optionalLocalDateTime = z
  .preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Fecha no válida").optional())
  .transform((v) => v ?? null);

const orderHeaderFields = z.object({
  /** A registered customer… */
  customer_id: optionalUuid,
  /** …or an occasional one, just by name. */
  customer_name: optionalText(120),
  delivery_at: optionalLocalDateTime,
  discount: money("El descuento").default(0),
  notes: optionalText(1000),
});

export const orderHeaderSchema = orderHeaderFields.refine((v) => v.customer_id || v.customer_name, { path: ["customer_name"], message: "Escribe el nombre del cliente" });

/** After production only notes and delivery date can change. */
export const orderLateHeaderSchema = orderHeaderFields.pick({ delivery_at: true, notes: true });

export const orderItemSchema = z
  .object({
    variant_id: z.uuid("Elige una presentación"),
    quantity: quantity("La cantidad"),
    unit_price: money("El precio"),
    discount: money("El descuento").default(0),
    notes: optionalText(300),
  })
  .refine((v) => v.quantity * v.unit_price - v.discount >= 0, { path: ["discount"], message: "El descuento es mayor que el importe" });

/** Lines captured on the new-order screen, sent as JSON in the `items` field. */
export const newOrderItemsSchema = z.preprocess(
  (v) => {
    if (typeof v !== "string" || v.trim() === "") return [];
    try { return JSON.parse(v); } catch { return []; }
  },
  z.array(orderItemSchema).min(1, "Agrega al menos un producto").max(100, "Demasiados productos en un pedido"),
);

const yesNo = z.preprocess((v) => (v === undefined || v === "" ? undefined : v), z.enum(["yes", "no"]).optional()).transform((v) => (v === undefined ? null : v === "yes"));

export const cancelOrderSchema = z.object({
  reason: z.string({ message: "Escribe el motivo" }).trim().min(3, "Escribe el motivo").max(300),
  return_ingredients: yesNo,
  return_finished_goods: yesNo,
});

export type OrderStatus = "pending" | "produced" | "delivered" | "cancelled";
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = { pending: "Pendiente", produced: "Producido", delivered: "Entregado", cancelled: "Cancelado" };
export const ORDER_STATUS_VARIANT = { pending: "warning", produced: "info", delivered: "success", cancelled: "muted" } as const;

export function parseOrderStatus(v: string | string[] | undefined): OrderStatus | "open" | "all" {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "pending" || s === "produced" || s === "delivered" || s === "cancelled" || s === "all" ? s : "open";
}
