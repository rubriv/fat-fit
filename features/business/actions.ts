"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS_COOKIE, canManageBusiness, requireTenant, requireUser } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import type { FormState } from "@/components/shared/form-message";
import { createBusinessSchema, updateBusinessSchema } from "./schemas";

const COOKIE_OPTS = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 };

export async function createBusiness(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = createBusinessSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("app")
    .rpc("create_business", { p_name: parsed.data.name, p_timezone: parsed.data.timezone });
  if (error || !data) return { ok: false, message: toUserMessage(error, "No se pudo crear el negocio.") };

  (await cookies()).set(BUSINESS_COOKIE, data, COOKIE_OPTS);
  redirect("/dashboard");
}

export async function updateBusiness(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await requireTenant();
  if (!canManageBusiness(ctx.role)) return { ok: false, message: "Solo el dueño o un administrador puede cambiar los ajustes." };
  const parsed = updateBusinessSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };

  const supabase = await createClient();
  // RLS (businesses_update) re-checks the role; .select() lets us detect a silent 0-row update.
  const { data, error } = await supabase.from("businesses").update(parsed.data).eq("id", ctx.business.id).select("id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "No se pudieron guardar los ajustes.") };

  revalidatePath("/", "layout");
  return { ok: true, message: "Ajustes guardados." };
}

export async function switchBusiness(formData: FormData) {
  const id = String(formData.get("businessId") ?? "");
  const ctx = await requireTenant();
  if (!ctx.businesses.some((b) => b.id === id)) return;
  (await cookies()).set(BUSINESS_COOKIE, id, COOKIE_OPTS);
  revalidatePath("/", "layout");
}
