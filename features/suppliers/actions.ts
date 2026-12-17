"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import { areCompatible, type Unit } from "@/lib/domain/units";
import type { FormState } from "@/components/shared/form-message";
import { presentationSchema, priceSchema, supplierSchema } from "./schemas";

export async function saveSupplier(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = supplierSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  if (id) {
    if (!z.uuid().safeParse(id).success) return { ok: false, message: "Proveedor no válido." };
    const { data, error } = await supabase.from("suppliers").update(parsed.data).eq("id", id).eq("business_id", business.id).select("id");
    if (error || !data?.length) return { ok: false, message: supplierError(error) };
    revalidatePath("/suppliers");
    return { ok: true, message: "Proveedor guardado." };
  }
  const { data, error } = await supabase.from("suppliers").insert({ ...parsed.data, business_id: business.id }).select("id").single();
  if (error || !data) return { ok: false, message: supplierError(error) };
  revalidatePath("/suppliers");
  redirect(`/suppliers/${data.id}`);
}

function supplierError(error: { code?: string } | null) {
  if (error?.code === "23505") return "Ya existe un proveedor con ese nombre.";
  return toUserMessage(error, "No se pudo guardar el proveedor.");
}

export async function addPresentation(supplierId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = presentationSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();

  const { data: ing } = await supabase.from("ingredients").select("base_unit").eq("id", parsed.data.ingredient_id).eq("business_id", business.id).maybeSingle();
  if (!ing) return { ok: false, message: "Ingrediente no encontrado." };
  if (!areCompatible(parsed.data.purchase_unit as Unit, ing.base_unit)) {
    return { ok: false, fieldErrors: { purchase_unit: ["La unidad no es compatible con la del ingrediente"] } };
  }

  const { package_price, ...presentation } = parsed.data;
  const { data: si, error } = await supabase
    .from("supplier_ingredients")
    .insert({ ...presentation, supplier_id: supplierId, business_id: business.id })
    .select("id")
    .single();
  if (error || !si) {
    return { ok: false, message: error?.code === "23505" ? "Ese proveedor ya tiene esa presentación para el ingrediente." : toUserMessage(error, "No se pudo agregar la presentación.") };
  }
  if (package_price !== null) {
    // base_unit_cost is recomputed by the database trigger
    const { error: pe } = await supabase.from("supplier_prices").insert({ business_id: business.id, supplier_ingredient_id: si.id, package_price, base_unit_cost: 0 });
    if (pe) return { ok: false, message: "La presentación se creó, pero no se pudo guardar el precio." };
  }
  revalidatePath(`/suppliers/${supplierId}`);
  revalidatePath(`/ingredients/${parsed.data.ingredient_id}`);
  return { ok: true, message: "Presentación agregada." };
}

export async function recordPrice(_prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = priceSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.from("supplier_prices").insert({ ...parsed.data, business_id: business.id, base_unit_cost: 0 });
  if (error) return { ok: false, message: toUserMessage(error, "No se pudo registrar el precio.") };
  revalidatePath("/suppliers", "layout");
  revalidatePath("/ingredients", "layout");
  return { ok: true, message: "Precio registrado." };
}

export async function setPresentationActive(id: string, active: boolean): Promise<FormState> {
  const { business } = await requireTenant();
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Presentación no válida." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("supplier_ingredients").update({ is_active: active }).eq("id", id).eq("business_id", business.id).select("supplier_id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudo actualizar.") };
  revalidatePath(`/suppliers/${data[0].supplier_id}`);
  return { ok: true, message: active ? "Presentación activada." : "Presentación desactivada." };
}
