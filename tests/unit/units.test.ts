import { describe, expect, it } from "vitest";
import { areCompatible, compatibleUnits, convertQty, IncompatibleUnitsError } from "@/lib/domain/units";

describe("units", () => {
  it("converts within a dimension", () => {
    expect(convertQty(1, "kg", "g")).toBe(1000);
    expect(convertQty(250, "g", "kg")).toBe(0.25);
    expect(convertQty(1.5, "l", "ml")).toBe(1500);
    expect(convertQty(12, "pcs", "pcs")).toBe(12);
  });
  it("rejects incompatible conversions", () => {
    expect(() => convertQty(1, "kg", "ml")).toThrow(IncompatibleUnitsError);
    expect(() => convertQty(1, "pcs", "g")).toThrow(IncompatibleUnitsError);
    expect(areCompatible("l", "g")).toBe(false);
  });
  it("lists compatible units", () => {
    expect(compatibleUnits("g")).toEqual(["g", "kg"]);
    expect(compatibleUnits("pcs")).toEqual(["pcs"]);
  });
  it("rounds to 4 decimals like numeric(14,4)", () => {
    expect(convertQty(1, "g", "kg")).toBe(0.001);
    expect(convertQty(0.33333, "kg", "g")).toBe(333.33);
  });
});
