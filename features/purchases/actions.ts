"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import { areCompatible } from "@/lib/domain/units";
import type { FormState } from "@/components/shared/form-message";
import { cancelSchema, newPurchaseSchema, purchaseHeaderSchema, purchaseItemSchema } from "./schemas";

const uuid = z.uuid();

function purchaseError(error: { code?: string; message?: string; hint?: string | null } | null, fallback: string) {
  if (error?.message?.includes("cannot be edited")) return "La compra ya no está pendiente; no se puede modificar.";
  if (error?.message?.includes("no items")) return "Agrega al menos un ingrediente antes de recibir.";
  if (error?.message?.includes("Received purchases cannot be cancelled")) return "Una compra recibida no se cancela: registra una devolución al proveedor en Inventario.";
  if (error?.message?.includes("Incompatible")) return "La unidad no es compatible con la del ingrediente.";
  return toUserMessage(error, fallback);
}

function refresh(id: string) {
  revalidatePath(`/purchases/${id}`);
  revalidatePath("/purchases");
}

export async function createPurchase(_prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = newPurchaseSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("purchases").insert({ ...parsed.data, business_id: business.id }).select("id").single();
  if (error || !data) return { ok: false, message: purchaseError(error, "No se pudo crear la compra.") };
  revalidatePath("/purchases");
  redirect(`/purchases/${data.id}`);
}

export async function updatePurchase(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = purchaseHeaderSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("purchases").update(parsed.data).eq("id", id).eq("business_id", business.id).select("id");
  if (error || !data?.length) return { ok: false, message: purchaseError(error, "No se pudo guardar la compra.") };
  refresh(id);
  return { ok: true, message: "Compra guardada." };
}

export async function addPurchaseItem(purchaseId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = purchaseItemSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data: ing } = await supabase.from("ingredients").select("base_unit").eq("id", parsed.data.ingredient_id).eq("business_id", business.id).maybeSingle();
  if (!ing) return { ok: false, message: "Ingrediente no encontrado." };
  if (!areCompatible(parsed.data.purchase_unit, ing.base_unit)) return { ok: false, fieldErrors: { purchase_unit: ["La unidad no es compatible con la del ingrediente"] } };
  const { error } = await supabase.from("purchase_items").insert({ ...parsed.data, purchase_id: purchaseId, business_id: business.id });
  if (error) return { ok: false, message: purchaseError(error, "No se pudo agregar el ingrediente.") };
  refresh(purchaseId);
  return { ok: true, message: "Agregado a la compra." };
}

export async function removePurchaseItem(purchaseId: string, itemId: string): Promise<FormState> {
  const { business } = await requireTenant();
  if (!uuid.safeParse(itemId).success) return { ok: false, message: "Partida no válida." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("purchase_items").delete().eq("id", itemId).eq("business_id", business.id).select("id");
  if (error || !data?.length) return { ok: false, message: purchaseError(error, "No se pudo quitar.") };
  refresh(purchaseId);
  return { ok: true, message: "Partida quitada." };
}

export async function receivePurchase(purchaseId: string): Promise<FormState> {
  await requireTenant();
  const supabase = await createClient();
  const { error } = await supabase.schema("app").rpc("receive_purchase", { p_purchase_id: purchaseId });
  if (error) return { ok: false, message: purchaseError(error, "No se pudo recibir la compra.") };
  refresh(purchaseId);
  revalidatePath("/inventory");
  return { ok: true, message: "Compra recibida. El inventario y los costos se actualizaron." };
}

export async function cancelPurchase(purchaseId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireTenant();
  const parsed = cancelSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.schema("app").rpc("cancel_purchase", { p_purchase_id: purchaseId, p_reason: parsed.data.reason });
  if (error) return { ok: false, message: purchaseError(error, "No se pudo cancelar la compra.") };
  refresh(purchaseId);
  return { ok: true, message: "Compra cancelada." };
}
