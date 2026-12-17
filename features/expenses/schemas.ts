import { z } from "zod";
import { decimal, requiredText } from "@/lib/zod-helpers";

export const expenseSchema = z.object({
  category_id: z.uuid("Elige una categoría"),
  description: requiredText("la descripción", 200),
  amount: decimal({ positive: true, label: "El monto" }).transform((n) => Math.round(n * 100) / 100),
  expense_date: z.string({ message: "Elige una fecha" }).regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida"),
  payment_method: z.enum(["cash", "transfer"], { message: "Elige cómo pagaste" }),
});

/** "2026-12" -> first and last day. */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

export function parseMonth(v: string | string[] | undefined, fallback: string): string {
  const s = Array.isArray(v) ? v[0] : v;
  return s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s) ? s : fallback;
}
