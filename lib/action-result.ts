import type { ZodError } from "zod";
import type { FormState } from "@/components/shared/form-message";

export function invalid(error: ZodError): FormState {
  return { ok: false, message: "Revisa los campos marcados.", fieldErrors: error.flatten().fieldErrors as Record<string, string[]> };
}

/** Reads a FormData into a plain object; empty strings become undefined. */
export function formToObject(formData: FormData): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v !== "string") continue;
    out[k] = v.trim() === "" ? undefined : v;
  }
  return out;
}
