import { z } from "zod";
import { decimal, optionalText, quantity } from "@/lib/zod-helpers";

export const batchSchema = z.object({
  product_id: z.uuid("Elige un producto"),
  planned_qty: quantity("La cantidad"),
  produced_qty: z
    .preprocess((v) => (v === "" ? undefined : v), decimal({ min: 0, label: "Lo que salió" }).optional())
    .transform((v) => (v === undefined ? null : Math.round(v * 10_000) / 10_000)),
  notes: optionalText(500),
});

export const voidSchema = z.object({ reason: z.string({ message: "Escribe el motivo" }).trim().min(3, "Escribe el motivo").max(300) });
