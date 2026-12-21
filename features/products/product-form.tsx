"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import type { Tables } from "@/types/database";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError } from "@/components/shared/form-message";
import { CheckboxCard } from "@/components/shared/checkbox-card";
import { useFormToast } from "@/components/shared/form-toast";
import { saveProduct } from "./actions";

export function ProductForm({ product, categories }: { product?: Tables<"products">; categories: { id: string; name: string }[] }) {
  const [state, form, pending] = useFormAction(saveProduct.bind(null, product?.id ?? null));
  useFormToast(state);
  const e = state?.fieldErrors;
  return (
    <form {...form} className="grid gap-5 md:grid-cols-2" noValidate>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="name">Nombre del producto</Label>
        <Input id="name" name="name" defaultValue={product?.name} placeholder="Galleta de chispas de chocolate" required maxLength={120} />
        <FieldError errors={e?.name} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="category_id">Categoría</Label>
        <NativeSelect id="category_id" name="category_id" defaultValue={product?.category_id ?? ""}>
          <option value="">Sin categoría</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </NativeSelect>
      </div>
      <div className="space-y-2">
        <Label htmlFor="unit_label">Cómo se llama una pieza</Label>
        <Input id="unit_label" name="unit_label" defaultValue={product?.unit_label ?? "galleta"} maxLength={40} />
        <p className="text-xs text-muted-foreground">La receta y el inventario de producto terminado se cuentan en esta unidad.</p>
        <FieldError errors={e?.unit_label} />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="description">Descripción</Label>
        <Textarea id="description" name="description" defaultValue={product?.description ?? ""} />
      </div>
      <CheckboxCard name="is_active" defaultChecked={product?.is_active ?? true} title="Activo" description="Los inactivos no aparecen al capturar pedidos." className="md:col-span-2" />
      <div className="md:col-span-2">
        <SubmitButton pending={pending}>{product ? "Guardar cambios" : "Crear producto"}</SubmitButton>
      </div>
    </form>
  );
}
