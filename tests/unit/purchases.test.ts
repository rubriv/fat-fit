import { describe, expect, it } from "vitest";
import { lineTotals, purchaseTotals, receivedUnitCost } from "@/lib/domain/purchases";
import { daysUntil, isoToZonedInput, todayIn, zonedInputToIso } from "@/lib/domain/dates";

describe("purchase math", () => {
  it("computes line subtotal, tax and total like the database", () => {
    expect(lineTotals({ packages: 3, packagePrice: 185, discount: 15, taxRate: 0.16 })).toEqual({ subtotal: 540, tax: 86.4, total: 626.4 });
  });

  it("subtracts the header discount from the purchase total", () => {
    const t = purchaseTotals([
      { packages: 2, packagePrice: 100, discount: 0, taxRate: 0 },
      { packages: 1, packagePrice: 50, discount: 0, taxRate: 0.16 },
    ], 25);
    expect(t).toEqual({ subtotal: 250, discount: 25, tax: 8, total: 233 });
  });

  it("prorates the header discount into the received unit cost", () => {
    // line subtotal 200 of 250 -> gets 20 of the 25 discount; 2 kg = 2000 g
    expect(receivedUnitCost({ packages: 2, packagePrice: 100, discount: 0, taxRate: 0 }, 2000, 250, 25, false)).toBeCloseTo(0.09);
    // tax counts as cost only when the business says so
    expect(receivedUnitCost({ packages: 1, packagePrice: 100, discount: 0, taxRate: 0.16 }, 1000, 100, 0, true)).toBeCloseTo(0.116);
  });
});

describe("dates", () => {
  it("uses the business timezone for today", () => {
    const now = new Date("2026-12-17T05:00:00Z"); // 23:00 on the 16th in Mexico City
    expect(todayIn("America/Mexico_City", now)).toBe("2026-12-16");
    expect(todayIn("UTC", now)).toBe("2026-12-17");
  });
  it("counts days until a date", () => {
    expect(daysUntil("2026-12-20", "2026-12-17")).toBe(3);
    expect(daysUntil("2026-12-15", "2026-12-17")).toBe(-2);
  });
});

describe("zoned datetime inputs", () => {
  it("round-trips a Mexico City wall time", () => {
    const iso = zonedInputToIso("2026-12-20T15:00", "America/Mexico_City");
    expect(iso).toBe("2026-12-20T21:00:00.000Z");
    expect(isoToZonedInput(iso, "America/Mexico_City")).toBe("2026-12-20T15:00");
  });
  it("handles DST zones", () => {
    expect(zonedInputToIso("2026-07-01T09:30", "America/Tijuana")).toBe("2026-07-01T16:30:00.000Z");
  });
});
