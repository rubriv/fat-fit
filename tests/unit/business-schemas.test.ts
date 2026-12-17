import { describe, expect, it } from "vitest";
import { updateBusinessSchema } from "@/features/business/schemas";

describe("updateBusinessSchema", () => {
  it("parses checkbox values from FormData", () => {
    const r = updateBusinessSchema.parse({ name: " Mi negocio ", timezone: "America/Mexico_City", allow_negative_stock: "on" });
    expect(r).toEqual({ name: "Mi negocio", timezone: "America/Mexico_City", allow_negative_stock: true, purchase_tax_is_cost: false });
  });
  it("rejects unknown timezones", () => {
    expect(updateBusinessSchema.safeParse({ name: "x", timezone: "Europe/Madrid" }).success).toBe(false);
  });
});

import { decimal } from "@/lib/zod-helpers";
describe("decimal", () => {
  const d = decimal({ min: 0, label: "x" });
  it("accepts comma decimals and rejects text", () => {
    expect(d.parse("1,5")).toBe(1.5);
    expect(d.safeParse("abc").error?.issues[0].message).toBe("Escribe un número válido");
    expect(d.safeParse("").error?.issues[0].message).toBe("Este campo es obligatorio");
    expect(d.safeParse("-1").error?.issues[0].message).toBe("No puede ser menor a 0");
  });
});
