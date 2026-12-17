"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import type { FormState } from "@/components/shared/form-message";
import { ingredientSchema } from "./schemas";

export async function saveIngredient(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = ingredientSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();

  if (id) {
    if (!z.uuid().safeParse(id).success) return { ok: false, message: "Ingrediente no válido." };
    const { data, error } = await supabase.from("ingredients").update(parsed.data).eq("id", id).eq("business_id", business.id).select("id");
    if (error || !data?.length) return { ok: false, message: ingredientError(error) };
    revalidatePath("/ingredients");
    return { ok: true, message: "Ingrediente guardado." };
  }
  const { data, error } = await supabase.from("ingredients").insert({ ...parsed.data, business_id: business.id }).select("id").single();
  if (error || !data) return { ok: false, message: ingredientError(error) };
  revalidatePath("/ingredients");
  redirect(`/ingredients/${data.id}`);
}

function ingredientError(error: { code?: string; message?: string } | null) {
  if (error?.code === "23505") return "Ya existe un ingrediente con ese nombre.";
  if (error?.message?.includes("Base unit cannot change")) return "No puedes cambiar la unidad: el ingrediente ya se usó en recetas o inventario.";
  return toUserMessage(error, "No se pudo guardar el ingrediente.");
}
