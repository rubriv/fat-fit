"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import type { FormState } from "@/components/shared/form-message";
import { isValidProductImagePath, packagingSchema, productSchema, variantSchema } from "./schemas";

const uuid = z.uuid();

export async function saveProduct(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = productSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  if (id) {
    if (!uuid.safeParse(id).success) return { ok: false, message: "Producto no válido." };
    const { data, error } = await supabase.from("products").update(parsed.data).eq("id", id).eq("business_id", business.id).select("id");
    if (error || !data?.length) return { ok: false, message: productError(error) };
    revalidatePath("/products", "layout");
    return { ok: true, message: "Producto guardado." };
  }
  const { data, error } = await supabase.from("products").insert({ ...parsed.data, business_id: business.id }).select("id").single();
  if (error || !data) return { ok: false, message: productError(error) };
  revalidatePath("/products");
  redirect(`/products/${data.id}`);
}

function productError(error: { code?: string } | null) {
  if (error?.code === "23505") return "Ya existe un producto con ese nombre.";
  return toUserMessage(error, "No se pudo guardar el producto.");
}

/** Called after the browser uploaded the file to Storage (RLS-checked folder). */
export async function setProductImage(productId: string, path: string | null): Promise<FormState> {
  const { business } = await requireTenant();
  if (!uuid.safeParse(productId).success) return { ok: false, message: "Producto no válido." };
  if (path !== null && !isValidProductImagePath(path, business.id, productId)) return { ok: false, message: "Imagen no válida." };
  const supabase = await createClient();
  const { data: current } = await supabase.from("products").select("image_path").eq("id", productId).eq("business_id", business.id).maybeSingle();
  if (!current) return { ok: false, message: "Producto no encontrado." };
  const { error } = await supabase.from("products").update({ image_path: path }).eq("id", productId).eq("business_id", business.id);
  if (error) return { ok: false, message: toUserMessage(error, "No se pudo guardar la imagen.") };
  if (current.image_path && current.image_path !== path) {
    await supabase.storage.from("product-images").remove([current.image_path]); // best effort
  }
  revalidatePath("/products", "layout");
  return { ok: true, message: path ? "Imagen actualizada." : "Imagen eliminada." };
}

export async function saveVariant(productId: string, variantId: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = variantSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  if (!uuid.safeParse(productId).success) return { ok: false, message: "Producto no válido." };
  const supabase = await createClient();
  const res = variantId
    ? await supabase.from("product_variants").update(parsed.data).eq("id", variantId).eq("business_id", business.id).select("id")
    : await supabase.from("product_variants").insert({ ...parsed.data, product_id: productId, business_id: business.id }).select("id");
  if (res.error || !res.data?.length) {
    return { ok: false, message: res.error?.code === "23505" ? "Ya existe una presentación con ese nombre." : toUserMessage(res.error, "No se pudo guardar la presentación.") };
  }
  revalidatePath(`/products/${productId}`);
  revalidatePath("/products");
  return { ok: true, message: variantId ? "Presentación guardada." : "Presentación creada." };
}

export async function addPackaging(productId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = packagingSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.from("variant_packaging").insert({ ...parsed.data, business_id: business.id });
  if (error) return { ok: false, message: error.code === "23505" ? "Ese empaque ya está en la presentación." : toUserMessage(error, "No se pudo agregar el empaque.") };
  revalidatePath(`/products/${productId}`);
  return { ok: true, message: "Empaque agregado." };
}

export async function removePackaging(productId: string, packagingId: string): Promise<FormState> {
  const { business } = await requireTenant();
  if (!uuid.safeParse(packagingId).success) return { ok: false, message: "Empaque no válido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("variant_packaging").delete().eq("id", packagingId).eq("business_id", business.id).select("id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudo quitar el empaque.") };
  revalidatePath(`/products/${productId}`);
  return { ok: true, message: "Empaque quitado." };
}
