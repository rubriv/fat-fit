import { z } from "zod";

export const TIMEZONES = [
  { value: "America/Mexico_City", label: "Centro (CDMX, Guadalajara, Monterrey)" },
  { value: "America/Cancun", label: "Sureste (Quintana Roo)" },
  { value: "America/Mazatlan", label: "Pacífico (Sinaloa, Nayarit, BCS)" },
  { value: "America/Hermosillo", label: "Sonora" },
  { value: "America/Tijuana", label: "Noroeste (Baja California)" },
] as const;

const timezone = z.enum(TIMEZONES.map((t) => t.value) as [string, ...string[]], { message: "Elige una zona horaria" });

export const createBusinessSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del negocio").max(120),
  timezone,
});

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const updateBusinessSchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre del negocio").max(120),
  timezone,
  allow_negative_stock: checkbox,
  purchase_tax_is_cost: checkbox,
});
