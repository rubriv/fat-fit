"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import type { FormState } from "@/components/shared/form-message";

/** Shows a toast whenever a form action returns a message. */
export function useFormToast(state: FormState) {
  useEffect(() => {
    if (!state?.message) return;
    (state.ok ? toast.success : toast.error)(state.message);
  }, [state]);
}
