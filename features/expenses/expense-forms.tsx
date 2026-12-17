"use client";

import { useState } from "react";
import { useFormAction } from "@/components/shared/use-form-action";
import { useFormToast } from "@/components/shared/form-toast";
import { FieldError } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { ReasonDialog } from "@/components/shared/reason-dialog";
import { FileUpload } from "@/components/shared/file-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { RECEIPT_TYPES } from "@/lib/storage-paths";
import { attachReceipt, createExpense, voidExpense } from "./actions";

export function ExpenseForm({ categories, today }: { categories: { id: string; name: string }[]; today: string }) {
  const [round, setRound] = useState(0);
  const [state, form, pending] = useFormAction(createExpense, { onSuccess: () => setRound((r) => r + 1) });
  useFormToast(state);
  return (
    <form {...form} key={round} className="grid gap-3" noValidate aria-label="Registrar gasto">
      <div className="space-y-1.5">
        <Label htmlFor="exp-desc">Descripción</Label>
        <Input id="exp-desc" name="description" placeholder="Ej. gas del horno" />
        <FieldError errors={state?.fieldErrors?.description} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="exp-amount">Monto</Label>
          <Input id="exp-amount" name="amount" inputMode="decimal" />
          <FieldError errors={state?.fieldErrors?.amount} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exp-date">Fecha</Label>
          <Input id="exp-date" name="expense_date" type="date" defaultValue={today} />
          <FieldError errors={state?.fieldErrors?.expense_date} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="exp-cat">Categoría</Label>
        <NativeSelect id="exp-cat" name="category_id" defaultValue="">
          <option value="">Elige…</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </NativeSelect>
        <FieldError errors={state?.fieldErrors?.category_id} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="exp-method">Forma de pago</Label>
        <NativeSelect id="exp-method" name="payment_method" defaultValue="cash">
          <option value="cash">Efectivo</option>
          <option value="transfer">Transferencia</option>
        </NativeSelect>
      </div>
      <SubmitButton pending={pending}>Registrar gasto</SubmitButton>
    </form>
  );
}

export function ExpenseActions({ expenseId, businessId, hasReceipt }: { expenseId: string; businessId: string; hasReceipt: boolean }) {
  return (
    <div className="flex flex-wrap gap-1">
      {hasReceipt ? null : (
        <FileUpload bucket="receipts" businessId={businessId} entity="expenses" ownerId={expenseId} accept={RECEIPT_TYPES} label="Comprobante" onUploaded={(p) => attachReceipt(expenseId, p)} />
      )}
      <ReasonDialog action={voidExpense.bind(null, expenseId)} trigger="Anular" title="¿Anular este gasto?" description="Queda en el historial como anulado y deja de contar en los totales." submitLabel="Anular gasto" />
    </div>
  );
}
