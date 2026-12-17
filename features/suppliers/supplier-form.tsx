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
import { saveSupplier } from "./actions";

export function SupplierForm({ supplier }: { supplier?: Tables<"suppliers"> }) {
  const [state, submit, pending] = useFormAction(saveSupplier.bind(null, supplier?.id ?? null));
  useFormToast(state);
  const e = state?.fieldErrors;
  const field = (name: keyof Tables<"suppliers">, label: string, props: React.ComponentProps<"input"> = {}) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={(supplier?.[name] as string | null) ?? ""} {...props} />
      <FieldError errors={e?.[name]} />
    </div>
  );
  return (
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-2" noValidate>
      {field("name", "Nombre comercial", { required: true, maxLength: 120 })}
      {field("contact_person", "Persona de contacto")}
      {field("phone", "Teléfono", { type: "tel", inputMode: "tel" })}
      {field("email", "Correo", { type: "email", inputMode: "email" })}
      {field("legal_name", "Razón social (opcional)")}
      {field("tax_id", "RFC (opcional)", { autoCapitalize: "characters" })}
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="address">Dirección</Label>
        <Textarea id="address" name="address" defaultValue={supplier?.address ?? ""} rows={2} />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="notes">Notas</Label>
        <Textarea id="notes" name="notes" defaultValue={supplier?.notes ?? ""} />
      </div>
      <CheckboxCard name="is_active" defaultChecked={supplier?.is_active ?? true} title="Activo" />
      <div className="md:col-span-2">
        <SubmitButton pending={pending}>{supplier ? "Guardar cambios" : "Crear proveedor"}</SubmitButton>
      </div>
    </form>
  );
}
