"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import { FieldError, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { ReasonDialog } from "@/components/shared/reason-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { produceBatch, voidBatch } from "./actions";

export function ConfirmBatchForm({ productId, qty, unitLabel }: { productId: string; qty: number; unitLabel: string }) {
  const [state, form, pending] = useFormAction(produceBatch);
  return (
    <form {...form} className="grid gap-3 sm:grid-cols-2" noValidate aria-label="Confirmar producción">
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="planned_qty" value={qty} />
      <div className="space-y-1.5">
        <Label htmlFor="produced_qty">{unitLabel}s que salieron bien</Label>
        <Input id="produced_qty" name="produced_qty" inputMode="decimal" placeholder={String(qty)} />
        <p className="text-xs text-muted-foreground">Déjalo vacío si salieron todas. La diferencia se registra como merma.</p>
        <FieldError errors={state?.fieldErrors?.produced_qty} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="batch-notes">Notas</Label>
        <Textarea id="batch-notes" name="notes" rows={2} />
      </div>
      <FormMessage state={state} />
      <div className="sm:col-span-2">
        <SubmitButton pending={pending} pendingText="Registrando…">
          Registrar producción
        </SubmitButton>
      </div>
    </form>
  );
}

export function VoidBatchDialog({ batchId }: { batchId: string }) {
  return (
    <ReasonDialog
      action={voidBatch.bind(null, batchId)}
      trigger="Anular tanda"
      title="¿Anular esta tanda?"
      description="Los ingredientes regresan al inventario y las piezas salen del inventario de producto terminado. La tanda queda en el historial como anulada."
      submitLabel="Anular tanda"
    />
  );
}
