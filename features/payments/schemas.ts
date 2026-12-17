import { z } from "zod";
import { decimal, optionalText } from "@/lib/zod-helpers";

export const PAYMENT_METHOD_LABEL = { cash: "Efectivo", transfer: "Transferencia" } as const;
export const PAYMENT_STATUS_LABEL = { unpaid: "Sin pagar", partial: "Pago parcial", paid: "Pagado" } as const;
export const PAYMENT_STATUS_VARIANT = { unpaid: "danger", partial: "warning", paid: "success" } as const;

export const paymentSchema = z.object({
  amount: decimal({ positive: true, label: "El monto" }).transform((n) => Math.round(n * 100) / 100),
  method: z.enum(["cash", "transfer"], { message: "Elige cómo pagó" }),
  paid_at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Fecha no válida"),
  reference: optionalText(80),
  notes: optionalText(300),
});

export const voidSchema = z.object({ reason: z.string({ message: "Escribe el motivo" }).trim().min(3, "Escribe el motivo").max(300) });
