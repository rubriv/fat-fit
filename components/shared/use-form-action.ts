"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { FormState } from "@/components/shared/form-message";

/**
 * Like useActionState, but submits through onSubmit so React does NOT reset
 * the form after the action. Users keep what they typed when validation fails.
 */
export function useFormAction(
  fn: (prev: FormState, formData: FormData) => Promise<FormState>,
  opts: { onSuccess?: () => void } = {},
) {
  const { onSuccess } = opts;
  const [state, dispatch, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const res = await fn(prev, fd);
    if (res?.ok) onSuccess?.();
    return res;
  }, null);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return [state, onSubmit, pending] as const;
}
