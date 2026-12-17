"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import type { Tables } from "@/types/database";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError } from "@/components/shared/form-message";
import { CheckboxCard } from "@/components/shared/checkbox-card";
import { useFormToast } from "@/components/shared/form-toast";
import { saveCustomer } from "./actions";

export function CustomerForm({ customer }: { customer?: Tables<"customers"> }) {
  const [state, form, pending] = useFormAction(saveCustomer.bind(null, customer?.id ?? null));
  useFormToast(state);
  const e = state?.fieldErrors;
  return (
    <form {...form} className="grid gap-5 md:grid-cols-2" noValidate>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="name">Nombre</Label>
        <Input id="name" name="name" defaultValue={customer?.name} required maxLength={120} />
        <FieldError errors={e?.name} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Teléfono</Label>
        <Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={customer?.phone ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Correo</Label>
        <Input id="email" name="email" type="email" inputMode="email" defaultValue={customer?.email ?? ""} />
        <FieldError errors={e?.email} />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="address">Dirección de entrega</Label>
        <Textarea id="address" name="address" rows={2} defaultValue={customer?.address ?? ""} />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="notes">Notas</Label>
        <Textarea id="notes" name="notes" defaultValue={customer?.notes ?? ""} />
      </div>
      <CheckboxCard name="is_active" defaultChecked={customer?.is_active ?? true} title="Activo" />
      <div className="md:col-span-2">
        <SubmitButton pending={pending}>{customer ? "Guardar cambios" : "Crear cliente"}</SubmitButton>
      </div>
    </form>
  );
}
