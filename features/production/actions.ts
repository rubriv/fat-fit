"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import type { FormState } from "@/components/shared/form-message";
import { batchSchema, voidSchema } from "./schemas";

export async function produceBatch(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireTenant();
  const parsed = batchSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.schema("app").rpc("produce_batch", {
    p_product: d.product_id,
    p_planned_qty: d.planned_qty,
    ...(d.produced_qty !== null ? { p_produced_qty: d.produced_qty } : {}),
    ...(d.notes ? { p_notes: d.notes } : {}),
  });
  if (error || !data) return { ok: false, message: toUserMessage(error, "No se pudo registrar la producción.") };
  revalidatePath("/production");
  revalidatePath("/inventory");
  redirect(`/production/${data}`);
}

export async function voidBatch(batchId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireTenant();
  const parsed = voidSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.schema("app").rpc("void_batch", { p_batch: batchId, p_reason: parsed.data.reason });
  if (error) return { ok: false, message: toUserMessage(error, "No se pudo anular la tanda.") };
  revalidatePath(`/production/${batchId}`);
  revalidatePath("/production");
  revalidatePath("/inventory");
  return { ok: true, message: "Tanda anulada. Los ingredientes regresaron al inventario." };
}
