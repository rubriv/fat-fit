import "server-only";
import { createClient } from "@/lib/supabase/server";
import { monthRange } from "./schemas";

export async function listExpenses(businessId: string, month: string) {
  const supabase = await createClient();
  const { from, to } = monthRange(month);
  const { data, error } = await supabase
    .from("expenses")
    .select("id, description, amount, expense_date, payment_method, receipt_path, voided_at, void_reason, category:categories(name)")
    .eq("business_id", businessId)
    .gte("expense_date", from)
    .lte("expense_date", to)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error("No se pudieron cargar los gastos");
  const rows = data ?? [];
  const paths = rows.map((r) => r.receipt_path).filter((p): p is string => !!p);
  const { data: signed } = paths.length ? await supabase.storage.from("receipts").createSignedUrls(paths, 60 * 10) : { data: [] };
  const url = new Map((signed ?? []).filter((s) => s.path && s.signedUrl).map((s) => [s.path as string, s.signedUrl]));
  const active = rows.filter((r) => !r.voided_at);
  const byCategory = new Map<string, number>();
  for (const r of active) byCategory.set(r.category?.name ?? "Sin categoría", (byCategory.get(r.category?.name ?? "Sin categoría") ?? 0) + Number(r.amount));
  return {
    rows: rows.map((r) => ({ ...r, receiptUrl: r.receipt_path ? url.get(r.receipt_path) ?? null : null })),
    total: active.reduce((s, r) => s + Number(r.amount), 0),
    byCategory: [...byCategory.entries()].sort((a, b) => b[1] - a[1]),
  };
}
