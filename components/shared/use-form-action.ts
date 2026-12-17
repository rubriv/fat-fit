"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { FormState } from "@/components/shared/form-message";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/**
 * useActionState wrapper. Spread the returned `form` props on <form>:
 * - once hydrated, onSubmit dispatches manually so React does NOT reset the
 *   form after the action (users keep what they typed when validation fails);
 * - before hydration, `action` keeps the submit as a server-action POST
 *   (never a GET that would put fields such as passwords in the URL).
 */
export function useFormAction(fn: Action, opts: { onSuccess?: () => void } = {}) {
  const { onSuccess } = opts;
  const action: Action = onSuccess
    ? async (prev, fd) => {
        const res = await fn(prev, fd);
        if (res?.ok) onSuccess();
        return res;
      }
    : fn;
  const [state, dispatch, pending] = useActionState(action, null);
  const form = {
    action: dispatch,
    onSubmit: (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      startTransition(() => dispatch(fd));
    },
  };
  return [state, form, pending] as const;
}
