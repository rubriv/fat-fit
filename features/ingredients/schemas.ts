import { z } from "zod";
import { UNITS } from "@/lib/domain/units";
import { checkbox, decimal, optionalText, optionalUuid, requiredText } from "@/lib/zod-helpers";

export const INGREDIENT_KIND_LABEL = { ingredient: "Ingrediente", packaging: "Empaque" } as const;

export const ingredientSchema = z.object({
  name: requiredText("el nombre"),
  kind: z.enum(["ingredient", "packaging"]),
  description: optionalText(500),
  category_id: optionalUuid,
  base_unit: z.enum(UNITS, { message: "Elige una unidad" }),
  min_stock: decimal({ min: 0, label: "El stock mínimo" }).default(0),
  tracks_expiration: checkbox,
  is_active: checkbox,
});
export type IngredientInput = z.infer<typeof ingredientSchema>;
