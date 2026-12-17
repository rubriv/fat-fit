import { describe, expect, it } from "vitest";
import { nextDay, profitAndLoss, summarizeByProduct, toCsv } from "@/lib/domain/reports";

describe("reports", () => {
  it("groups sold items by product with margin", () => {
    const rows = summarizeByProduct([
      { productName: "Chispas", units: 12, revenue: 240, cost: 40 },
      { productName: "Avena", units: 6, revenue: 100, cost: 30 },
      { productName: "Chispas", units: 6, revenue: 120, cost: 20 },
    ]);
    expect(rows[0]).toMatchObject({ productName: "Chispas", units: 18, revenue: 360, cost: 60, profit: 300 });
    expect(rows[0].margin).toBeCloseTo(0.8333);
    expect(rows[1].productName).toBe("Avena");
  });

  it("computes gross and net profit", () => {
    expect(profitAndLoss({ sales: 1000, cost: 300, expenses: 200 })).toMatchObject({ gross: 700, net: 500, grossMargin: 0.7 });
    expect(profitAndLoss({ sales: 0, cost: 0, expenses: 50 }).grossMargin).toBeNull();
  });

  it("adds a day across month ends", () => {
    expect(nextDay("2026-12-31")).toBe("2027-01-01");
    expect(nextDay("2028-02-28")).toBe("2028-02-29");
  });

  it("escapes CSV and neutralizes formulas", () => {
    const csv = toCsv(["a", "b"], [["Galleta, chispas", '=HYPERLINK("x")'], [1.5, null]]);
    expect(csv.startsWith("\uFEFFa,b\r\n")).toBe(true);
    expect(csv).toContain('"Galleta, chispas"');
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain("1.5,\r\n");
  });
});
