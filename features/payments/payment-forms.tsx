"use client";

import { useState } from "react";
import { useFormAction } from "@/components/shared/use-form-action";
import { useFormToast } from "@/components/shared/form-toast";
import { FieldError } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { ReasonDialog } from "@/components/shared/reason-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { registerPayment, voidPayment } from "./actions";

export function PaymentForm({ orderId, balance, now }: { orderId: string; balance: number; now: string }) {
  const [round, setRound] = useState(0);
  const [state, form, pending] = useFormAction(registerPayment.bind(null, orderId), { onSuccess: () => setRound((r) => r + 1) });
  useFormToast(state);
  return (
    <form {...form} key={round} className="grid gap-3 sm:grid-cols-2" noValidate aria-label="Registrar pago">
      <div className="space-y-1.5">
        <Label htmlFor="pay-amount">Monto</Label>
        <Input id="pay-amount" name="amount" inputMode="decimal" defaultValue={balance.toFixed(2)} />
        <FieldError errors={state?.fieldErrors?.amount} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pay-method">Forma de pago</Label>
        <NativeSelect id="pay-method" name="method" defaultValue="cash">
          <option value="cash">Efectivo</option>
          <option value="transfer">Transferencia</option>
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pay-date">Fecha</Label>
        <Input id="pay-date" name="paid_at" type="datetime-local" defaultValue={now} />
        <FieldError errors={state?.fieldErrors?.paid_at} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pay-ref">Referencia (opcional)</Label>
        <Input id="pay-ref" name="reference" placeholder="Ej. folio de la transferencia" />
      </div>
      <div className="sm:col-span-2"><SubmitButton pending={pending}>Registrar pago</SubmitButton></div>
    </form>
  );
}

export function VoidPaymentDialog({ orderId, paymentId }: { orderId: string; paymentId: string }) {
  return (
    <ReasonDialog
      action={voidPayment.bind(null, orderId, paymentId)}
      trigger="Anular"
      title="¿Anular este pago?"
      description="El pago queda en el historial como anulado y el saldo del pedido se recalcula."
      submitLabel="Anular pago"
    />
  );
}
