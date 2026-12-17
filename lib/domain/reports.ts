// Pure aggregation helpers for reports and the dashboard.

export type SoldItem = { productName: string; units: number; revenue: number; cost: number };

export function summarizeByProduct(items: SoldItem[]) {
  const map = new Map<string, SoldItem>();
  for (const i of items) {
    const cur = map.get(i.productName) ?? { productName: i.productName, units: 0, revenue: 0, cost: 0 };
    cur.units += i.units;
    cur.revenue += i.revenue;
    cur.cost += i.cost;
    map.set(i.productName, cur);
  }
  return [...map.values()]
    .map((r) => ({ ...r, profit: r.revenue - r.cost, margin: r.revenue > 0 ? (r.revenue - r.cost) / r.revenue : null }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function profitAndLoss(input: { sales: number; cost: number; expenses: number }) {
  const gross = input.sales - input.cost;
  return {
    ...input,
    gross,
    grossMargin: input.sales > 0 ? gross / input.sales : null,
    net: gross - input.expenses,
  };
}

/** Day after an ISO date (YYYY-MM-DD). */
export function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

const FORMULA = /^[=+\-@\t\r]/;

/** RFC 4180 CSV with a BOM so Excel opens accents correctly; neutralizes spreadsheet formulas. */
export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return "";
    if (typeof v === "number") return String(v);
    const s = FORMULA.test(v) ? `'${v}` : v;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
