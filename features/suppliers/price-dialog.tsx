"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import { useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError } from "@/components/shared/form-message";
import { useFormToast } from "@/components/shared/form-toast";
import { recordPrice } from "./actions";

export function RecordPriceDialog({ supplierIngredientId, presentation }: { supplierIngredientId: string; presentation: string }) {
  const [open, setOpen] = useState(false);
  const [state, form, pending] = useFormAction(recordPrice, { onSuccess: () => setOpen(false) });
  useFormToast(state);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">Nuevo precio</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Nuevo precio</DialogTitle>
        <DialogDescription>{presentation}. El precio anterior se conserva en el historial.</DialogDescription>
        <form {...form} className="grid gap-4" noValidate>
          <input type="hidden" name="supplier_ingredient_id" value={supplierIngredientId} />
          <div className="space-y-2">
            <Label htmlFor={`price-${supplierIngredientId}`}>Precio por paquete</Label>
            <Input id={`price-${supplierIngredientId}`} name="package_price" inputMode="decimal" autoFocus />
            <FieldError errors={state?.fieldErrors?.package_price} />
          </div>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
            <SubmitButton pending={pending}>Guardar precio</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
