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
import { UNITS, UNIT_LABELS } from "@/lib/domain/units";
import { saveIngredient } from "./actions";

type Props = {
  ingredient?: Tables<"ingredients">;
  categories: { id: string; name: string }[];
  unitLocked?: boolean;
  defaultKind?: "ingredient" | "packaging";
};

export function IngredientForm({ ingredient, categories, unitLocked = false, defaultKind = "ingredient" }: Props) {
  const [state, submit, pending] = useFormAction(saveIngredient.bind(null, ingredient?.id ?? null));
  useFormToast(state);
  const e = state?.fieldErrors;
  return (
    <form onSubmit={submit} className="grid gap-5 md:grid-cols-2" noValidate>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="name">Nombre</Label>
        <Input id="name" name="name" defaultValue={ingredient?.name} required maxLength={120} />
        <FieldError errors={e?.name} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="kind">Tipo</Label>
        <NativeSelect id="kind" name="kind" defaultValue={ingredient?.kind ?? defaultKind}>
          <option value="ingredient">Ingrediente</option>
          <option value="packaging">Empaque (cajas, bolsas, etiquetas)</option>
        </NativeSelect>
      </div>
      <div className="space-y-2">
        <Label htmlFor="category_id">Categoría</Label>
        <NativeSelect id="category_id" name="category_id" defaultValue={ingredient?.category_id ?? ""}>
          <option value="">Sin categoría</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </NativeSelect>
      </div>
      <div className="space-y-2">
        <Label htmlFor="base_unit">Unidad de inventario</Label>
        <NativeSelect id="base_unit" name="base_unit" defaultValue={ingredient?.base_unit ?? "g"} disabled={unitLocked}>
          {UNITS.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
        </NativeSelect>
        {unitLocked ? (
          <>
            <input type="hidden" name="base_unit" value={ingredient?.base_unit} />
            <p className="text-xs text-muted-foreground">Ya se usó en recetas o inventario; la unidad no se puede cambiar.</p>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">Recomendado: g para sólidos, ml para líquidos, pzas para empaques.</p>
        )}
        <FieldError errors={e?.base_unit} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="min_stock">Stock mínimo</Label>
        <Input id="min_stock" name="min_stock" inputMode="decimal" defaultValue={ingredient ? String(ingredient.min_stock) : "0"} />
        <FieldError errors={e?.min_stock} />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="description">Descripción</Label>
        <Textarea id="description" name="description" defaultValue={ingredient?.description ?? ""} maxLength={500} />
      </div>
      <CheckboxCard name="tracks_expiration" defaultChecked={ingredient?.tracks_expiration ?? false} title="Controlar caducidad" description="Pide fecha de caducidad al recibir compras y avisa antes de que venza." />
      <CheckboxCard name="is_active" defaultChecked={ingredient?.is_active ?? true} title="Activo" description="Los inactivos no aparecen para recetas ni compras nuevas." />
      <div className="md:col-span-2">
        <SubmitButton pending={pending}>{ingredient ? "Guardar cambios" : "Crear ingrediente"}</SubmitButton>
      </div>
    </form>
  );
}
