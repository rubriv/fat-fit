"use client";

import { useRef } from "react";
import { useFormAction } from "@/components/shared/use-form-action";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/shared/form-message";
import { useFormToast } from "@/components/shared/form-toast";
import { createCategory } from "./actions";
import type { CATEGORY_KINDS } from "./schemas";

export function AddCategoryForm({ kind }: { kind: (typeof CATEGORY_KINDS)[number] }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, form, pending] = useFormAction(createCategory, { onSuccess: () => ref.current?.reset() });
  useFormToast(state);
  return (
    <form ref={ref} {...form} className="flex items-start gap-2" noValidate>
      <input type="hidden" name="kind" value={kind} />
      <div className="flex-1">
        <Input name="name" placeholder="Nueva categoría" aria-label="Nueva categoría" maxLength={80} />
        <FieldError errors={state?.fieldErrors?.name} />
      </div>
      <Button type="submit" variant="outline" disabled={pending}>Agregar</Button>
    </form>
  );
}
