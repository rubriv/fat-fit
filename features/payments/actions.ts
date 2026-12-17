"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import { zonedInputToIso } from "@/lib/domain/dates";
import type { FormState } from "@/components/shared/form-message";
import { paymentSchema, voidSchema } from "./schemas";

function refresh(orderId: string) {
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/payments");
  revalidatePath("/dashboard");
}

export async function registerPayment(orderId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = paymentSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  const supabase = await createClient();
  const { data: bal } = await supabase.from("order_balances").select("balance, order_status").eq("order_id", orderId).eq("business_id", business.id).maybeSingle();
  if (!bal) return { ok: false, message: "Pedido no encontrado." };
  if (bal.order_status === "cancelled") return { ok: false, message: "No se registran pagos en pedidos cancelados." };
  if (d.amount > Number(bal.balance ?? 0) + 0.005) return { ok: false, fieldErrors: { amount: [`El saldo es de ${Number(bal.balance ?? 0).toFixed(2)}`] } };
  const { error } = await supabase.from("payments").insert({
    business_id: business.id, order_id: orderId, amount: d.amount, method: d.method, reference: d.reference, notes: d.notes,
    paid_at: zonedInputToIso(d.paid_at, business.timezone),
  });
  if (error) return { ok: false, message: toUserMessage(error, "No se pudo registrar el pago.") };
  refresh(orderId);
  return { ok: true, message: "Pago registrado." };
}

export async function voidPayment(orderId: string, paymentId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = voidSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  if (!z.uuid().safeParse(paymentId).success) return { ok: false, message: "Pago no válido." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payments")
    .update({ voided_at: new Date().toISOString(), void_reason: parsed.data.reason })
    .eq("id", paymentId)
    .eq("business_id", business.id)
    .is("voided_at", null)
    .select("id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudo anular el pago.") };
  refresh(orderId);
  return { ok: true, message: "Pago anulado." };
}
