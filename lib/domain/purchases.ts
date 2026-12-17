// Purchase line math. Mirrors the generated columns of purchase_items and the
// cost logic of app.receive_purchase (0005) so the form can preview totals.

export type PurchaseLine = { packages: number; packagePrice: number; discount: number; taxRate: number };

const r2 = (n: number) => Math.round(n * 100) / 100;

export function lineTotals(l: PurchaseLine) {
  const base = l.packages * l.packagePrice - l.discount;
  return { subtotal: r2(base), tax: r2(base * l.taxRate), total: r2(base * (1 + l.taxRate)) };
}

export function purchaseTotals(lines: PurchaseLine[], headerDiscount: number) {
  const t = lines.map(lineTotals);
  const subtotal = r2(t.reduce((s, x) => s + x.subtotal, 0));
  const tax = r2(t.reduce((s, x) => s + x.tax, 0));
  return { subtotal, discount: headerDiscount, tax, total: r2(t.reduce((s, x) => s + x.total, 0) - headerDiscount) };
}

/** Cost per base unit that receiving will assign to a line (header discount prorated by subtotal). */
export function receivedUnitCost(line: PurchaseLine, qtyBase: number, itemsSubtotal: number, headerDiscount: number, taxIsCost: boolean) {
  const { subtotal, tax } = lineTotals(line);
  const share = itemsSubtotal > 0 ? (headerDiscount * subtotal) / itemsSubtotal : 0;
  return (subtotal - share + (taxIsCost ? tax : 0)) / qtyBase;
}
