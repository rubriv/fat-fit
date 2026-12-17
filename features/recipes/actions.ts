"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { canManageBusiness, requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import { areCompatible } from "@/lib/domain/units";
import type { FormState } from "@/components/shared/form-message";
import { draftSchema, itemSchema, itemUpdateSchema, newVersionSchema } from "./schemas";

const uuid = z.uuid();

function done(productId: string, message: string): FormState {
  revalidatePath(`/products/${productId}/recipe`);
  revalidatePath(`/products/${productId}`);
  return { ok: true, message };
}

function recipeError(error: { code?: string; message?: string } | null, fallback: string) {
  if (error?.code === "23505" && error.message?.includes("one_draft_per_recipe")) return "Ya hay un borrador abierto. Termínalo o descártalo.";
  if (error?.code === "23505") return "Ese ingrediente ya está en la receta.";
  if (error?.message?.includes("frozen") || error?.message?.includes("cannot be edited")) return "Esta versión ya está activa y no se puede editar. Crea una nueva versión.";
  if (error?.message?.includes("no ingredients")) return "Agrega al menos un ingrediente antes de activar.";
  return toUserMessage(error, fallback);
}

export async function createVersion(productId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireTenant();
  const parsed = newVersionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  if (!uuid.safeParse(productId).success) return { ok: false, message: "Producto no válido." };
  const supabase = await createClient();
  const { error } = await supabase.schema("app").rpc("create_recipe_version", {
    p_product_id: productId,
    p_yield: parsed.data.yield_qty,
    ...(parsed.data.copy_from ? { p_copy_from: parsed.data.copy_from } : {}),
  });
  if (error) return { ok: false, message: recipeError(error, "No se pudo crear la versión.") };
  return done(productId, "Borrador creado.");
}

export async function updateDraft(productId: string, versionId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = draftSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.from("recipe_versions").update(parsed.data).eq("id", versionId).eq("business_id", business.id).eq("status", "draft").select("id");
  if (error || !data?.length) return { ok: false, message: recipeError(error, "No se pudo guardar el borrador.") };
  return done(productId, "Borrador guardado.");
}

async function checkUnit(ingredientId: string, unit: string, businessId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("ingredients").select("base_unit").eq("id", ingredientId).eq("business_id", businessId).maybeSingle();
  if (!data) return "Ingrediente no encontrado.";
  if (!areCompatible(unit as never, data.base_unit)) return "La unidad no es compatible con la del ingrediente.";
  return null;
}

export async function addItem(productId: string, versionId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = itemSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const unitError = await checkUnit(parsed.data.ingredient_id, parsed.data.unit, business.id);
  if (unitError) return { ok: false, fieldErrors: { unit: [unitError] } };
  const supabase = await createClient();
  // quantity_base is recomputed by the database trigger
  const { error } = await supabase.from("recipe_items").insert({ ...parsed.data, recipe_version_id: versionId, business_id: business.id, quantity_base: 0 });
  if (error) return { ok: false, message: recipeError(error, "No se pudo agregar el ingrediente.") };
  return done(productId, "Ingrediente agregado.");
}

export async function updateItem(productId: string, itemId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = itemUpdateSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data: item } = await supabase.from("recipe_items").select("ingredient_id").eq("id", itemId).eq("business_id", business.id).maybeSingle();
  if (!item) return { ok: false, message: "Ingrediente no encontrado." };
  const unitError = await checkUnit(item.ingredient_id, parsed.data.unit, business.id);
  if (unitError) return { ok: false, fieldErrors: { unit: [unitError] } };
  const { error } = await supabase.from("recipe_items").update(parsed.data).eq("id", itemId).eq("business_id", business.id);
  if (error) return { ok: false, message: recipeError(error, "No se pudo actualizar.") };
  return done(productId, "Cantidad actualizada.");
}

export async function removeItem(productId: string, itemId: string): Promise<FormState> {
  const { business } = await requireTenant();
  if (!uuid.safeParse(itemId).success) return { ok: false, message: "Ingrediente no válido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("recipe_items").delete().eq("id", itemId).eq("business_id", business.id).select("id");
  if (error || !data?.length) return { ok: false, message: recipeError(error, "No se pudo quitar el ingrediente.") };
  return done(productId, "Ingrediente quitado.");
}

export async function activateVersion(productId: string, versionId: string): Promise<FormState> {
  const { role } = await requireTenant();
  if (!canManageBusiness(role)) return { ok: false, message: "Solo el dueño o un administrador puede activar recetas." };
  const supabase = await createClient();
  const { error } = await supabase.schema("app").rpc("activate_recipe_version", { p_version_id: versionId });
  if (error) return { ok: false, message: recipeError(error, "No se pudo activar la versión.") };
  return done(productId, "Versión activada. Las producciones nuevas usarán esta receta.");
}

export async function deleteDraft(productId: string, versionId: string): Promise<FormState> {
  await requireTenant();
  const supabase = await createClient();
  const { error } = await supabase.schema("app").rpc("delete_recipe_draft", { p_version_id: versionId });
  if (error) return { ok: false, message: recipeError(error, "No se pudo descartar el borrador.") };
  return done(productId, "Borrador descartado.");
}
