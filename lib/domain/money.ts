export function formatMoney(amount: number, currency = "MXN", locale = "es-MX"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}

/** Unit cost with enough precision for per-gram prices (e.g. $0.185/g). */
export function formatUnitCost(amount: number, unit: string, currency = "MXN"): string {
  const digits = amount < 1 ? 4 : 2;
  const s = new Intl.NumberFormat("es-MX", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: digits }).format(amount);
  return `${s}/${unit}`;
}
