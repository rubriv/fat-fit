import { z } from "zod";
import { requiredText } from "@/lib/zod-helpers";

export const CATEGORY_KINDS = ["product", "ingredient", "expense"] as const;
export const CATEGORY_KIND_LABEL = { product: "Productos", ingredient: "Ingredientes", expense: "Gastos" } as const;

export const categorySchema = z.object({
  kind: z.enum(CATEGORY_KINDS),
  name: requiredText("el nombre", 80),
});
