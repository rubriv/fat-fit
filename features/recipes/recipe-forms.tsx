"use client";

import { useState } from "react";
import { useFormAction } from "@/components/shared/use-form-action";
import { useFormToast } from "@/components/shared/form-toast";
import { FieldError } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { UNIT_LABELS, compatibleUnits, type Unit } from "@/lib/domain/units";
import { addItem, createVersion, updateDraft, updateItem } from "./actions";

type IngredientOption = { id: string; name: string; base_unit: Unit };

export function NewVersionForm({ productId, copyFrom, defaultYield, unitLabel }: { productId: string; copyFrom?: string; defaultYield: number; unitLabel: string }) {
  const [state, form, pending] = useFormAction(createVersion.bind(null, productId));
  useFormToast(state);
  return (
    <form {...form} className="flex flex-wrap items-end gap-3" noValidate>
      {copyFrom ? <input type="hidden" name="copy_from" value={copyFrom} /> : null}
      <div className="w-40 space-y-1.5">
        <Label htmlFor="new-yield">Rinde ({unitLabel}s)</Label>
        <Input id="new-yield" name="yield_qty" inputMode="decimal" defaultValue={defaultYield} />
        <FieldError errors={state?.fieldErrors?.yield_qty} />
      </div>
      <SubmitButton pending={pending}>{copyFrom ? "Nueva versión (copiar la activa)" : "Empezar receta"}</SubmitButton>
    </form>
  );
}

export function DraftForm({ productId, versionId, yieldQty, notes, unitLabel }: { productId: string; versionId: string; yieldQty: number; notes: string | null; unitLabel: string }) {
  const [state, form, pending] = useFormAction(updateDraft.bind(null, productId, versionId));
  useFormToast(state);
  return (
    <form {...form} className="grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="draft-yield">Rinde ({unitLabel}s)</Label>
        <Input id="draft-yield" name="yield_qty" inputMode="decimal" defaultValue={yieldQty} />
        <FieldError errors={state?.fieldErrors?.yield_qty} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="draft-notes">Notas</Label>
        <Textarea id="draft-notes" name="notes" rows={1} defaultValue={notes ?? ""} placeholder="Ej. hornear 12 min a 180 °C" />
      </div>
      <SubmitButton pending={pending} variant="outline">Guardar</SubmitButton>
    </form>
  );
}

export function AddItemForm({ productId, versionId, options }: { productId: string; versionId: string; options: IngredientOption[] }) {
  const [state, form, pending] = useFormAction(addItem.bind(null, productId, versionId));
  useFormToast(state);
  const [ingredientId, setIngredientId] = useState("");
  const selected = options.find((o) => o.id === ingredientId);
  const units = selected ? compatibleUnits(selected.base_unit) : [];
  if (options.length === 0) return <p className="text-sm text-muted-foreground">Da de alta ingredientes para poder armar la receta.</p>;
  return (
    <form {...form} className="flex flex-wrap items-start gap-2" noValidate>
      <div className="min-w-48 flex-1">
        <NativeSelect name="ingredient_id" aria-label="Ingrediente" value={ingredientId} onChange={(e) => setIngredientId(e.target.value)}>
          <option value="">Ingrediente…</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </NativeSelect>
        <FieldError errors={state?.fieldErrors?.ingredient_id} />
      </div>
      <div className="w-28">
        <Input name="quantity" inputMode="decimal" aria-label="Cantidad" placeholder="Cantidad" />
        <FieldError errors={state?.fieldErrors?.quantity} />
      </div>
      <div className="w-24">
        <NativeSelect key={selected?.base_unit ?? "none"} name="unit" aria-label="Unidad" defaultValue={selected?.base_unit ?? ""} disabled={!selected}>
          {units.length === 0 ? <option value="">Unidad</option> : units.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
        </NativeSelect>
        <FieldError errors={state?.fieldErrors?.unit} />
      </div>
      <Button type="submit" disabled={pending}>Agregar</Button>
    </form>
  );
}

export function ItemEditForm({ productId, itemId, quantity, unit, baseUnit, name }: { productId: string; itemId: string; quantity: number; unit: Unit; baseUnit: Unit; name: string }) {
  const [state, form, pending] = useFormAction(updateItem.bind(null, productId, itemId));
  useFormToast(state);
  return (
    <form {...form} className="flex items-start gap-2" noValidate>
      <div className="w-24">
        <Input name="quantity" inputMode="decimal" defaultValue={quantity} aria-label={`Cantidad de ${name}`} />
        <FieldError errors={state?.fieldErrors?.quantity} />
      </div>
      <div className="w-20">
        <NativeSelect name="unit" defaultValue={unit} aria-label={`Unidad de ${name}`}>
          {compatibleUnits(baseUnit).map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
        </NativeSelect>
        <FieldError errors={state?.fieldErrors?.unit} />
      </div>
      <Button type="submit" variant="outline" size="sm" disabled={pending} className="h-9">OK</Button>
    </form>
  );
}
