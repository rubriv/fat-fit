"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/shared/form-message";
import { useFormToast } from "@/components/shared/form-toast";
import { UNIT_LABELS, type Unit } from "@/lib/domain/units";
import { addPackaging } from "./actions";

export function AddPackagingForm({ productId, variantId, options }: { productId: string; variantId: string; options: { id: string; name: string; base_unit: Unit }[] }) {
  const [state, submit, pending] = useFormAction(addPackaging.bind(null, productId));
  useFormToast(state);
  if (options.length === 0) return <p className="text-xs text-muted-foreground">Da de alta empaques (tipo “Empaque”) en Ingredientes para agregarlos aquí.</p>;
  return (
    <form onSubmit={submit} className="flex flex-wrap items-start gap-2" noValidate>
      <input type="hidden" name="variant_id" value={variantId} />
      <div className="min-w-40 flex-1">
        <NativeSelect name="ingredient_id" aria-label="Empaque" defaultValue="">
          <option value="">Empaque…</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name} ({UNIT_LABELS[o.base_unit]})</option>)}
        </NativeSelect>
        <FieldError errors={state?.fieldErrors?.ingredient_id} />
      </div>
      <div className="w-24">
        <Input name="quantity" inputMode="decimal" defaultValue="1" aria-label="Cantidad" />
        <FieldError errors={state?.fieldErrors?.quantity} />
      </div>
      <Button type="submit" variant="outline" disabled={pending}>Agregar</Button>
    </form>
  );
}
