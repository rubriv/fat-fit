"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError, FormMessage } from "@/components/shared/form-message";
import { TimezoneSelect } from "@/components/shared/timezone-select";
import { createBusiness } from "@/features/business/actions";

export function CreateBusinessForm() {
  const [state, action] = useActionState(createBusiness, null);
  return (
    <form action={action} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="name">Nombre del negocio</Label>
        <Input id="name" name="name" placeholder="Ej. FatFit Galletas" required maxLength={120} />
        <FieldError errors={state?.fieldErrors?.name} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="timezone">Zona horaria</Label>
        <TimezoneSelect id="timezone" name="timezone" defaultValue="America/Mexico_City" />
        <FieldError errors={state?.fieldErrors?.timezone} />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingText="Creando…">Crear negocio</SubmitButton>
    </form>
  );
}
