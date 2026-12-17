import { z } from "zod";
import { UNITS } from "@/lib/domain/units";
import { optionalText, quantity } from "@/lib/zod-helpers";

export const draftSchema = z.object({
  yield_qty: quantity("El rendimiento"),
  notes: optionalText(1000),
});

export const newVersionSchema = z.object({
  yield_qty: quantity("El rendimiento"),
  copy_from: z.preprocess((v) => (v === "" ? undefined : v), z.uuid().optional()),
});

export const itemSchema = z.object({
  ingredient_id: z.uuid("Elige un ingrediente"),
  quantity: quantity("La cantidad"),
  unit: z.enum(UNITS, { message: "Elige una unidad" }),
});

export const itemUpdateSchema = itemSchema.omit({ ingredient_id: true });

export const calcSchema = z.object({ qty: quantity("La cantidad") });

export const VERSION_STATUS_LABEL = { draft: "Borrador", active: "Activa", archived: "Archivada" } as const;
