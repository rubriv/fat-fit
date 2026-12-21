"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError } from "@/components/shared/form-message";
import { useFormToast } from "@/components/shared/form-toast";
import { compatibleUnits, UNIT_LABELS, type Unit } from "@/lib/domain/units";
import { addPresentation } from "./actions";

type Ingredient = { id: string; name: string; base_unit: Unit };

export function AddPresentationDialog({ supplierId, ingredients }: { supplierId: string; ingredients: Ingredient[] }) {
  const [open, setOpen] = useState(false);
  const [ingredientId, setIngredientId] = useState("");
  const [state, form, pending] = useFormAction(addPresentation.bind(null, supplierId), { onSuccess: () => setOpen(false) });
  useFormToast(state);

  const ing = ingredients.find((i) => i.id === ingredientId);
  const units = ing ? compatibleUnits(ing.base_unit) : [];
  const e = state?.fieldErrors;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm"><Plus /> Agregar presentación</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Nueva presentación</DialogTitle>
        <DialogDescription>Cómo te vende este proveedor el ingrediente, por ejemplo “Bolsa 2 kg”.</DialogDescription>
        {ingredients.length === 0 ? (
          <p className="text-sm text-muted-foreground">Primero da de alta ingredientes.</p>
        ) : (
          <form {...form} className="grid gap-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="ingredient_id">Ingrediente</Label>
              <NativeSelect id="ingredient_id" name="ingredient_id" value={ingredientId} onChange={(ev) => setIngredientId(ev.target.value)} required>
                <option value="">Elige…</option>
                {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </NativeSelect>
              <FieldError errors={e?.ingredient_id} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="presentation">Presentación</Label>
              <Input id="presentation" name="presentation" placeholder="Bolsa 2 kg" required />
              <FieldError errors={e?.presentation} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="package_qty">Contenido</Label>
                <Input id="package_qty" name="package_qty" inputMode="decimal" placeholder="2" />
                <FieldError errors={e?.package_qty} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="purchase_unit">Unidad</Label>
                <NativeSelect id="purchase_unit" name="purchase_unit" disabled={!ing} key={ingredientId}>
                  {units.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
                </NativeSelect>
                <FieldError errors={e?.purchase_unit} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="package_price">Precio (opcional)</Label>
                <Input id="package_price" name="package_price" inputMode="decimal" placeholder="340.00" />
                <FieldError errors={e?.package_price} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="supplier_code">Código (opcional)</Label>
                <Input id="supplier_code" name="supplier_code" />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
              <SubmitButton pending={pending}>Agregar</SubmitButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
