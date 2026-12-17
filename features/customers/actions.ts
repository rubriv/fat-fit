"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import type { FormState } from "@/components/shared/form-message";
import { customerSchema, fiscalProfileSchema } from "./schemas";

const uuid = z.uuid();

export async function saveCustomer(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = customerSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  if (id) {
    if (!uuid.safeParse(id).success) return { ok: false, message: "Cliente no válido." };
    const { data, error } = await supabase.from("customers").update(parsed.data).eq("id", id).eq("business_id", business.id).select("id");
    if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudo guardar el cliente.") };
    revalidatePath("/customers", "layout");
    return { ok: true, message: "Cliente guardado." };
  }
  const { data, error } = await supabase.from("customers").insert({ ...parsed.data, business_id: business.id }).select("id").single();
  if (error || !data) return { ok: false, message: toUserMessage(error, "No se pudo crear el cliente.") };
  revalidatePath("/customers");
  redirect(`/customers/${data.id}`);
}

/** Creates or updates a fiscal profile. Making it default unsets the previous default. */
export async function saveFiscalProfile(customerId: string, profileId: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = fiscalProfileSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  if (!uuid.safeParse(customerId).success) return { ok: false, message: "Cliente no válido." };
  const supabase = await createClient();

  if (parsed.data.is_default) {
    let q = supabase.from("customer_fiscal_profiles").update({ is_default: false }).eq("customer_id", customerId).eq("business_id", business.id);
    if (profileId) q = q.neq("id", profileId);
    const { error } = await q;
    if (error) return { ok: false, message: toUserMessage(error) };
  }
  const res = profileId
    ? await supabase.from("customer_fiscal_profiles").update(parsed.data).eq("id", profileId).eq("business_id", business.id).select("id")
    : await supabase.from("customer_fiscal_profiles").insert({ ...parsed.data, customer_id: customerId, business_id: business.id }).select("id");
  if (res.error || !res.data?.length) return { ok: false, message: toUserMessage(res.error, "No se pudo guardar el perfil fiscal.") };
  revalidatePath(`/customers/${customerId}`);
  return { ok: true, message: "Datos fiscales guardados." };
}

export async function setFiscalProfileActive(customerId: string, profileId: string, active: boolean): Promise<FormState> {
  const { business } = await requireTenant();
  if (!uuid.safeParse(profileId).success) return { ok: false, message: "Perfil no válido." };
  const supabase = await createClient();
  const patch = active ? { is_active: true } : { is_active: false, is_default: false };
  const { data, error } = await supabase.from("customer_fiscal_profiles").update(patch).eq("id", profileId).eq("business_id", business.id).select("id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudo actualizar.") };
  revalidatePath(`/customers/${customerId}`);
  return { ok: true, message: active ? "Perfil activado." : "Perfil desactivado." };
}
