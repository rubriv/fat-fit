import { z } from "zod";
import { checkbox, money, optionalText, optionalUuid, quantity, requiredText } from "@/lib/zod-helpers";

export const productSchema = z.object({
  name: requiredText("el nombre"),
  description: optionalText(1000),
  category_id: optionalUuid,
  unit_label: requiredText("cómo se llama una pieza", 40),
  is_active: checkbox,
});

export const variantSchema = z.object({
  name: requiredText("el nombre de la presentación"),
  units_per_variant: quantity("Las piezas"),
  price: money("El precio"),
  sku: optionalText(60),
  is_active: checkbox,
});

export const packagingSchema = z.object({
  variant_id: z.uuid(),
  ingredient_id: z.uuid("Elige un empaque"),
  quantity: quantity("La cantidad"),
});

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/** Storage path must live in the tenant's folder for that product. */
export function isValidProductImagePath(path: string, businessId: string, productId: string): boolean {
  const prefix = `${businessId}/products/${productId}/`;
  return path.startsWith(prefix) && /^[0-9a-f-]{36}\.(webp|jpg|jpeg|png)$/.test(path.slice(prefix.length));
}
