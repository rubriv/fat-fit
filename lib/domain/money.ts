export function formatMoney(amount: number, currency = "MXN", locale = "es-MX"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}
