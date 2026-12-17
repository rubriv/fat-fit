"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import type { FormState } from "@/components/shared/form-message";
import { categorySchema } from "./schemas";

export async function createCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = categorySchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({ ...parsed.data, business_id: business.id });
  if (error) return { ok: false, message: error.code === "23505" ? "Ya existe esa categoría." : toUserMessage(error, "No se pudo crear la categoría.") };
  revalidatePath("/", "layout");
  return { ok: true, message: "Categoría creada." };
}

export async function setCategoryActive(id: string, active: boolean): Promise<FormState> {
  const { business } = await requireTenant();
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Categoría no válida." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").update({ is_active: active })
    .eq("id", id).eq("business_id", business.id).select("id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudo actualizar.") };
  revalidatePath("/settings/categories");
  return { ok: true, message: active ? "Categoría activada." : "Categoría desactivada." };
}
