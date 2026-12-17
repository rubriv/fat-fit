"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authMessage } from "@/lib/errors";
import type { FormState } from "@/components/shared/form-message";
import { loginSchema, safeNext } from "./schemas";

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { ok: false, message: authMessage(error.code) };
  redirect(safeNext(parsed.data.next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
