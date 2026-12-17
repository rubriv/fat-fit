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
import { UNIT_LABELS, compatibleUnits, formatQty, type Unit } from "@/lib/domain/units";
import { recordAdjustment } from "./actions";
import { ADJUSTMENT_TYPES } from "./schemas";

type Lot = { lot_id: string | null; lot_code: string | null; expires_on: string | null; quantity: number };

export function AdjustmentForm({ ingredientId, baseUnit, lots }: { ingredientId: string; baseUnit: Unit; lots: Lot[] }) {
  const [type, setType] = useState<string>("waste");
  const [round, setRound] = useState(0);
  const [state, form, pending] = useFormAction(recordAdjustment.bind(null, ingredientId), { onSuccess: () => setRound((r) => r + 1) });
  useFormToast(state);
  const incoming = ADJUSTMENT_TYPES.find((t) => t.value === type)?.direction === "in";
  return (
    <form {...form} key={round} className="grid gap-3 sm:grid-cols-2" noValidate aria-label="Registrar movimiento">
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="adj-type">Tipo</Label>
        <NativeSelect id="adj-type" name="type" value={type} onChange={(e) => setType(e.target.value)}>
          {ADJUSTMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="adj-qty">Cantidad</Label>
        <Input id="adj-qty" name="quantity" inputMode="decimal" />
        <FieldError errors={state?.fieldErrors?.quantity} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="adj-unit">Unidad</Label>
        <NativeSelect id="adj-unit" name="unit" defaultValue={baseUnit}>
          {compatibleUnits(baseUnit).map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
        </NativeSelect>
        <FieldError errors={state?.fieldErrors?.unit} />
      </div>
      {incoming ? (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="adj-cost">Costo por {UNIT_LABELS[baseUnit]} (opcional)</Label>
            <Input id="adj-cost" name="unit_cost" inputMode="decimal" placeholder="Usa el costo actual" />
            <FieldError errors={state?.fieldErrors?.unit_cost} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="adj-expires">Caduca (opcional)</Label>
            <Input id="adj-expires" name="expires_on" type="date" />
          </div>
        </>
      ) : lots.length > 1 ? (
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="adj-lot">Lote</Label>
          <NativeSelect id="adj-lot" name="lot_id" defaultValue="">
            <option value="">El que caduca primero (automático)</option>
            {lots.map((l) => (
              <option key={l.lot_id} value={l.lot_id ?? ""}>
                {l.lot_code ?? "Sin código"} · {formatQty(l.quantity, baseUnit)}{l.expires_on ? ` · caduca ${l.expires_on}` : ""}
              </option>
            ))}
          </NativeSelect>
        </div>
      ) : null}
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="adj-reason">Motivo</Label>
        <Textarea id="adj-reason" name="reason" rows={2} placeholder="Ej. se mojó la bolsa, conteo del viernes" />
        <FieldError errors={state?.fieldErrors?.reason} />
      </div>
      <div className="sm:col-span-2"><SubmitButton pending={pending}>Registrar</SubmitButton></div>
    </form>
  );
}
