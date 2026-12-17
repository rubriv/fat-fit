import { describe, expect, it } from "vitest";
import { costChange, costRecipe, costVariant, scaleRecipe } from "@/lib/domain/costing";

// Master-plan example: 24 cookies = 500 g flour, 250 g butter, 200 g chocolate, 150 g sugar
const items = [
  { ingredientId: "flour", quantityBase: 500, unitCost: 0.03 },
  { ingredientId: "butter", quantityBase: 250, unitCost: 0.2 },
  { ingredientId: "choc", quantityBase: 200, unitCost: 0.185 },
  { ingredientId: "sugar", quantityBase: 150, unitCost: null },
];

describe("costRecipe", () => {
  it("computes batch and unit cost and flags missing costs", () => {
    const c = costRecipe(items, 24);
    expect(c.batchCost).toBe(15 + 50 + 37);
    expect(c.unitCost).toBe(4.25);
    expect(c.missingCosts).toEqual(["sugar"]);
    expect(c.lines.find((l) => l.ingredientId === "butter")?.share).toBeCloseTo(50 / 102);
  });
  it("rejects a zero yield", () => {
    expect(() => costRecipe(items, 0)).toThrow();
  });
});

describe("costVariant", () => {
  it("adds packaging and computes margin", () => {
    const v = costVariant(4.25, 12, 8, 240);
    expect(v.productCost).toBe(51);
    expect(v.totalCost).toBe(59);
    expect(v.margin).toBe(181);
    expect(v.marginPct).toBeCloseTo(0.7542, 4);
  });
  it("has no margin % for free items", () => {
    expect(costVariant(1, 1, 0, 0).marginPct).toBeNull();
  });
});

describe("scaleRecipe", () => {
  it("scales like the SQL function (4 decimals)", () => {
    const s = scaleRecipe(items, 24, 36);
    expect(s.map((i) => i.required)).toEqual([750, 375, 300, 225]);
    expect(scaleRecipe([{ quantityBase: 100 }], 3, 1)[0].required).toBe(33.3333);
  });
});

describe("costChange", () => {
  it("returns relative change", () => {
    expect(costChange(4, 5)).toBe(0.25);
    expect(costChange(null, 5)).toBeNull();
    expect(costChange(0, 5)).toBeNull();
  });
});
