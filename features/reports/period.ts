import { monthRange } from "@/features/expenses/schemas";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function shift(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function presets(today: string) {
  const [y, m] = today.split("-").map(Number);
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  return [
    { label: "Este mes", from: `${today.slice(0, 7)}-01`, to: today },
    { label: "Mes pasado", ...monthRange(prev) },
    { label: "Últimos 7 días", from: shift(today, -6), to: today },
    { label: "Hoy", from: today, to: today },
  ];
}

export function parsePeriod(sp: Record<string, string | string[] | undefined>, today: string) {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const from = one(sp.from);
  const to = one(sp.to);
  if (from && to && DATE.test(from) && DATE.test(to) && from <= to) return { from, to };
  return presets(today)[0];
}
