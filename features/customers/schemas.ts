import { z } from "zod";
import { CFDI_USE_CODES, RFC_REGEX, TAX_REGIME_CODES } from "@/lib/domain/sat";
import { checkbox, optionalEmail, optionalText, requiredText } from "@/lib/zod-helpers";

export const customerSchema = z.object({
  name: requiredText("el nombre"),
  phone: optionalText(40),
  email: optionalEmail,
  address: optionalText(300),
  notes: optionalText(1000),
  is_active: checkbox,
});

export const fiscalProfileSchema = z.object({
  rfc: z.string({ message: "Escribe el RFC" }).trim().toUpperCase().regex(RFC_REGEX, "RFC no válido (12 o 13 caracteres)"),
  legal_name: requiredText("la razón social", 250).transform((s) => s.toUpperCase()),
  fiscal_postal_code: z.string({ message: "Escribe el código postal" }).trim().regex(/^\d{5}$/, "Código postal de 5 dígitos"),
  tax_regime: z.enum(TAX_REGIME_CODES, { message: "Elige el régimen fiscal" }),
  cfdi_use: z.enum(CFDI_USE_CODES, { message: "Elige el uso de CFDI" }),
  is_default: checkbox,
});
