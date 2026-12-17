import { z } from "zod";
import { UNITS } from "@/lib/domain/units";
import { RFC_REGEX } from "@/lib/domain/sat";
import { checkbox, decimal, money, optionalEmail, optionalText, quantity, requiredText } from "@/lib/zod-helpers";

export const supplierSchema = z.object({
  name: requiredText("el nombre comercial"),
  legal_name: optionalText(200),
  tax_id: z
    .preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().toUpperCase().regex(RFC_REGEX, "RFC no válido").optional())
    .transform((v) => v ?? null),
  phone: optionalText(40),
  email: optionalEmail,
  address: optionalText(300),
  contact_person: optionalText(120),
  notes: optionalText(1000),
  is_active: checkbox,
});

const optionalPrice = z
  .preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), money("El precio").optional())
  .transform((v) => v ?? null);

export const presentationSchema = z.object({
  ingredient_id: z.uuid("Elige un ingrediente"),
  presentation: requiredText("la presentación", 120),
  package_qty: quantity("El contenido"),
  purchase_unit: z.enum(UNITS, { message: "Elige una unidad" }),
  supplier_code: optionalText(60),
  package_price: optionalPrice,
});

export const priceSchema = z.object({
  supplier_ingredient_id: z.uuid(),
  package_price: decimal({ min: 0, label: "El precio" }).transform((n) => Math.round(n * 100) / 100),
});
