import { z } from "zod";

/** Optional trimmed text; empty -> null. */
export const optionalText = (max = 500) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional())
    .transform((v) => v ?? null);

export const requiredText = (label: string, max = 120) =>
  z.string({ message: `Escribe ${label}` }).trim().min(1, `Escribe ${label}`).max(max);

export const optionalEmail = z
  .preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().toLowerCase().pipe(z.email("Correo no válido")).optional())
  .transform((v) => v ?? null);

export const optionalUuid = z
  .preprocess((v) => (v === "" || v === "none" ? undefined : v), z.uuid().optional())
  .transform((v) => v ?? null);

export const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

/** Decimal number from a text input, accepting "1,5" and "1.5". `label` is kept for call-site readability. */
export const decimal = (opts: { min?: number; positive?: boolean; label: string }) =>
  z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v.replace(/,/g, "."))) : v),
    (() => {
      let n = z.number({ error: (iss) => (iss.input === undefined ? "Este campo es obligatorio" : "Escribe un número válido") });
      if (opts.positive) n = n.gt(0, "Debe ser mayor a 0");
      if (opts.min !== undefined) n = n.min(opts.min, `No puede ser menor a ${opts.min}`);
      return n;
    })(),
  );

export const money = (label: string) =>
  decimal({ min: 0, label }).transform((n) => Math.round(n * 100) / 100);

/** Positive quantity rounded to 4 decimals like numeric(14,4). */
export const quantity = (label: string) =>
  decimal({ positive: true, label }).transform((n) => Math.round(n * 10_000) / 10_000);
