"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import { isTenantPath } from "@/lib/storage-paths";
import type { FormState } from "@/components/shared/form-message";
import { voidSchema } from "@/features/payments/schemas";
import { expenseSchema } from "./schemas";

const uuid = z.uuid();

export async function createExpense(_prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = expenseSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data: cat } = await supabase.from("categories").select("id").eq("id", parsed.data.category_id).eq("business_id", business.id).eq("kind", "expense").maybeSingle();
  if (!cat) return { ok: false, fieldErrors: { category_id: ["Elige una categoría de gastos"] } };
  const { error } = await supabase.from("expenses").insert({ ...parsed.data, business_id: business.id });
  if (error) return { ok: false, message: toUserMessage(error, "No se pudo registrar el gasto.") };
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return { ok: true, message: "Gasto registrado." };
}

export async function attachReceipt(expenseId: string, path: string): Promise<FormState> {
  const { business } = await requireTenant();
  if (!uuid.safeParse(expenseId).success || !isTenantPath(path, business.id, "expenses", expenseId, ["jpg", "png", "webp", "pdf"])) return { ok: false, message: "Archivo no válido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("expenses").update({ receipt_path: path }).eq("id", expenseId).eq("business_id", business.id).is("voided_at", null).select("id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudo adjuntar el comprobante.") };
  revalidatePath("/expenses");
  return { ok: true, message: "Comprobante adjuntado." };
}

export async function voidExpense(expenseId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = voidSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .update({ voided_at: new Date().toISOString(), void_reason: parsed.data.reason })
    .eq("id", expenseId)
    .eq("business_id", business.id)
    .is("voided_at", null)
    .select("id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudo anular el gasto.") };
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  return { ok: true, message: "Gasto anulado." };
}
