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
