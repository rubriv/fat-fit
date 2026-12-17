"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import { useEffect } from "react";
import { toast } from "sonner";
import type { Business } from "@/types/database";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError } from "@/components/shared/form-message";
import { TimezoneSelect } from "@/components/shared/timezone-select";
import { updateBusiness } from "@/features/business/actions";

export function BusinessSettingsForm({ business, canEdit }: { business: Business; canEdit: boolean }) {
  const [state, form, pending] = useFormAction(updateBusiness);

  useEffect(() => {
    if (!state?.message) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  return (
    <form {...form} className="space-y-5" noValidate>
      <fieldset disabled={!canEdit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input id="name" name="name" defaultValue={business.name} required maxLength={120} />
          <FieldError errors={state?.fieldErrors?.name} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="timezone">Zona horaria</Label>
          <TimezoneSelect id="timezone" name="timezone" defaultValue={business.timezone} />
          <FieldError errors={state?.fieldErrors?.timezone} />
        </div>
        <Toggle
          name="allow_negative_stock"
          defaultChecked={business.allow_negative_stock}
          title="Permitir inventario negativo"
          description="Si está apagado, nunca se podrá producir sin ingredientes suficientes. Si está encendido, el dueño puede autorizarlo caso por caso."
        />
        <Toggle
          name="purchase_tax_is_cost"
          defaultChecked={business.purchase_tax_is_cost}
          title="Sumar el IVA de las compras al costo"
          description="Enciéndelo si no acreditas el IVA de tus compras."
        />
      </fieldset>
      {canEdit ? (
        <SubmitButton pending={pending}>Guardar cambios</SubmitButton>
      ) : (
        <p className="text-sm text-muted-foreground">Solo el dueño o un administrador puede cambiar estos ajustes.</p>
      )}
    </form>
  );
}

function Toggle({ name, defaultChecked, title, description }: { name: string; defaultChecked: boolean; title: string; description: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] border-border bg-card p-3 has-[:checked]:border-caramel has-[:checked]:bg-primary-soft/60">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 size-4 accent-[var(--primary)]" />
      <span className="space-y-0.5">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
    </label>
  );
}
