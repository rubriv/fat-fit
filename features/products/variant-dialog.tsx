"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import type { Tables } from "@/types/database";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError } from "@/components/shared/form-message";
import { CheckboxCard } from "@/components/shared/checkbox-card";
import { useFormToast } from "@/components/shared/form-toast";
import { saveVariant } from "./actions";

export function VariantDialog({ productId, unitLabel, variant }: { productId: string; unitLabel: string; variant?: Tables<"product_variants"> }) {
  const [open, setOpen] = useState(false);
  const [state, form, pending] = useFormAction(saveVariant.bind(null, productId, variant?.id ?? null), { onSuccess: () => setOpen(false) });
  useFormToast(state);
  const e = state?.fieldErrors;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {variant ? <Button size="sm" variant="ghost" aria-label={`Editar ${variant.name}`}><Pencil /></Button> : <Button size="sm"><Plus /> Agregar presentación</Button>}
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{variant ? "Editar presentación" : "Nueva presentación"}</DialogTitle>
        <DialogDescription>Cómo se vende: por ejemplo “Caja de 12”. Todas las presentaciones usan la misma receta.</DialogDescription>
        <form {...form} className="grid gap-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="v-name">Nombre</Label>
            <Input id="v-name" name="name" defaultValue={variant?.name} placeholder="Ej. Caja de 12" />
            <FieldError errors={e?.name} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="v-units">Piezas ({unitLabel})</Label>
              <Input id="v-units" name="units_per_variant" inputMode="decimal" defaultValue={variant ? String(variant.units_per_variant) : ""} placeholder="12" />
              <FieldError errors={e?.units_per_variant} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="v-price">Precio de venta</Label>
              <Input id="v-price" name="price" inputMode="decimal" defaultValue={variant ? String(variant.price) : ""} placeholder="240.00" />
              <FieldError errors={e?.price} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="v-sku">SKU <span className="font-medium text-muted-foreground">· opcional</span></Label>
            <Input id="v-sku" name="sku" defaultValue={variant?.sku ?? ""} />
          </div>
          <CheckboxCard name="is_active" defaultChecked={variant?.is_active ?? true} title="Disponible para pedidos" description="Si la apagas, no aparece al capturar." />
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
            <SubmitButton pending={pending}>{variant ? "Guardar" : "Crear presentación"}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
