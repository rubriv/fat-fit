"use client";

import { useEffect, useRef } from "react";
import { useListTransition } from "@/components/shared/list-transition";

const SEARCH_DELAY_MS = 350;

/**
 * GET filter form that updates the URL with a client-side navigation instead of
 * a full page load. Selects and month pickers apply on change; search boxes
 * apply while typing (debounced) and on Enter. Changing a filter returns to page 1.
 */
export function AutoSubmitForm({ children, ...props }: Omit<React.ComponentProps<"form">, "onSubmit" | "onChange" | "onInput">) {
  const { navigate } = useListTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function apply(form: HTMLFormElement) {
    if (timer.current) clearTimeout(timer.current);
    const search = new URLSearchParams();
    for (const [k, v] of new FormData(form)) {
      if (typeof v === "string" && v.trim() !== "") search.append(k, v.trim());
    }
    navigate(search);
  }

  return (
    <form
      {...props}
      onSubmit={(e) => {
        e.preventDefault();
        apply(e.currentTarget);
      }}
      onChange={(e) => {
        const t = e.target;
        if (t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && t.type === "month" && t.value)) apply(e.currentTarget);
      }}
      onInput={(e) => {
        const t = e.target;
        if (t instanceof HTMLInputElement && t.type === "search") {
          const form = e.currentTarget;
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => apply(form), SEARCH_DELAY_MS);
        }
      }}
    >
      {children}
    </form>
  );
}
