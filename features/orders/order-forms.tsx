"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useFormAction } from "@/components/shared/use-form-action";
import { useFormToast } from "@/components/shared/form-toast";
import { FieldError, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { ReasonDialog } from "@/components/shared/reason-dialog";
import { CustomerCombobox } from "@/components/shared/customer-combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatMoney } from "@/lib/domain/money";
import { addOrderItem, cancelOrder, createOrder, produceOrder, updateOrder } from "./actions";

type Header = { customer_id: string | null; customer_name?: string | null; delivery_at: string; discount: number; notes: string | null };

function HeaderFields({ state, customers, defaults, late }: { state: ReturnType<typeof useFormAction>[0]; customers: { id: string; name: string }[]; defaults: Header; late?: boolean }) {
  return (
    <>
      {late ? null : (
        <div className="space-y-1.5">
          <Label htmlFor="customer_name">Cliente</Label>
          <CustomerCombobox customers={customers} defaultId={defaults.customer_id} defaultName={defaults.customer_name ?? null} invalid={!!state?.fieldErrors?.customer_name} />
          <FieldError errors={state?.fieldErrors?.customer_name} />
          <FieldError errors={state?.fieldErrors?.customer_id} />
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="delivery_at">Entrega</Label>
        <Input id="delivery_at" name="delivery_at" type="datetime-local" defaultValue={defaults.delivery_at} />
        <FieldError errors={state?.fieldErrors?.delivery_at} />
      </div>
      {late ? null : (
        <div className="space-y-1.5">
          <Label htmlFor="order-discount">Descuento general</Label>
          <Input id="order-discount" name="discount" inputMode="decimal" defaultValue={defaults.discount || ""} placeholder="0" />
          <FieldError errors={state?.fieldErrors?.discount} />
        </div>
      )}
      <div className="col-span-full space-y-1.5">
        <Label htmlFor="order-notes">Notas</Label>
        <Textarea id="order-notes" name="notes" rows={2} defaultValue={defaults.notes ?? ""} placeholder="Ej. dedicatoria, dirección, alergias" />
      </div>
    </>
  );
}

export function NewOrderForm({ customers }: { customers: { id: string; name: string }[] }) {
  const [state, form, pending] = useFormAction(createOrder);
  return (
    <form {...form} className="grid gap-4 sm:grid-cols-2" noValidate>
      <HeaderFields state={state} customers={customers} defaults={{ customer_id: null, customer_name: null, delivery_at: "", discount: 0, notes: null }} />
      <FormMessage state={state} />
      <div className="col-span-full"><SubmitButton pending={pending}>Crear pedido</SubmitButton></div>
    </form>
  );
}

export function OrderHeaderForm({ id, customers, header, late }: { id: string; customers: { id: string; name: string }[]; header: Header; late: boolean }) {
  const [state, form, pending] = useFormAction(updateOrder.bind(null, id, late));
  useFormToast(state);
  return (
    <form {...form} className="grid gap-4" noValidate>
      <HeaderFields state={state} customers={customers} defaults={header} late={late} />
      <div><SubmitButton pending={pending} variant="outline">Guardar</SubmitButton></div>
    </form>
  );
}

type VariantOption = { id: string; label: string; price: number };

export function AddOrderItemForm({ orderId, variants, currency }: { orderId: string; variants: VariantOption[]; currency: string }) {
  const [variantId, setVariantId] = useState("");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");
  const [discount, setDiscount] = useState("");
  const [round, setRound] = useState(0);
  const [state, form, pending] = useFormAction(addOrderItem.bind(null, orderId), {
    onSuccess: () => {
      setVariantId("");
      setQty("1");
      setPrice("");
      setDiscount("");
      setRound((r) => r + 1);
    },
  });
  useFormToast(state);
  const n = (v: string) => Number(v.replace(",", ".")) || 0;
  if (variants.length === 0) return <p className="text-sm text-muted-foreground">Da de alta productos con presentaciones para poder venderlos.</p>;
  return (
    <form {...form} key={round} className="grid gap-3 sm:grid-cols-4" noValidate aria-label="Agregar al pedido">
      <div className="space-y-1.5 sm:col-span-4">
        <Label htmlFor="order-variant">Producto</Label>
        <NativeSelect
          id="order-variant"
          name="variant_id"
          value={variantId}
          onChange={(e) => {
            setVariantId(e.target.value);
            const v = variants.find((x) => x.id === e.target.value);
            if (v) setPrice(String(v.price));
          }}
        >
          <option value="">Elige…</option>
          {variants.map((v) => <option key={v.id} value={v.id}>{v.label} · {formatMoney(v.price, currency)}</option>)}
        </NativeSelect>
        <FieldError errors={state?.fieldErrors?.variant_id} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="order-qty">Cantidad</Label>
        <Input id="order-qty" name="quantity" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} />
        <FieldError errors={state?.fieldErrors?.quantity} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="order-price">Precio</Label>
        <Input id="order-price" name="unit_price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        <FieldError errors={state?.fieldErrors?.unit_price} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="order-item-discount">Descuento</Label>
        <Input id="order-item-discount" name="discount" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0" />
        <FieldError errors={state?.fieldErrors?.discount} />
      </div>
      <div className="flex items-end justify-between gap-2">
        <p className="text-sm text-muted-foreground" data-testid="item-preview">{formatMoney(Math.max(0, n(qty) * n(price) - n(discount)), currency)}</p>
        <Button type="submit" disabled={pending}>Agregar</Button>
      </div>
    </form>
  );
}

export function ProduceOrderButton({ orderId, canUseStock, blocked }: { orderId: string; canUseStock: boolean; blocked: boolean }) {
  const [useStock, setUseStock] = useState(true);
  const [pending, start] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button disabled={pending || blocked}>Marcar como producido</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>¿Marcar el pedido como producido?</AlertDialogTitle>
        <AlertDialogDescription>
          Se descuentan del inventario los ingredientes y empaques. Si después se cancela, podrás decidir si regresan.
        </AlertDialogDescription>
        {canUseStock ? (
          <label className="flex items-start gap-2 rounded-xl border border-border p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4" checked={useStock} onChange={(e) => setUseStock(e.target.checked)} />
            <span>Usar primero las piezas que ya tengo listas (producción por adelantado).</span>
          </label>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              start(async () => {
                const res = await produceOrder(orderId, canUseStock && useStock);
                if (res?.message) (res.ok ? toast.success : toast.error)(res.message);
              })
            }
          >
            Producir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function YesNo({ name, label, yes, no }: { name: string; label: string; yes: string; no: string }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <label className="flex items-start gap-2 text-sm"><input type="radio" name={name} value="yes" className="mt-0.5 size-4" /> {yes}</label>
      <label className="flex items-start gap-2 text-sm"><input type="radio" name={name} value="no" className="mt-0.5 size-4" /> {no}</label>
    </fieldset>
  );
}

const CANCEL_REASONS = ["Lo canceló el cliente", "Error al capturar", "No alcanzan los ingredientes", "Otro"];

export function CancelOrderDialog({ orderId, produced, usedStock, producedBatches }: { orderId: string; produced: boolean; usedStock: boolean; producedBatches: boolean }) {
  return (
    <ReasonDialog
      action={cancelOrder.bind(null, orderId)}
      trigger="Cancelar pedido"
      title="¿Cancelar el pedido?"
      description={produced ? "El pedido ya se produjo. Decide qué pasa con lo que se usó; el pedido y sus movimientos quedan en el historial." : "Aún no se produce, así que el inventario no cambia. No se puede deshacer."}
      submitLabel="Sí, cancelar pedido"
      reasons={CANCEL_REASONS}
      destructive
    >
      {produced && producedBatches ? (
        <YesNo name="return_ingredients" label="Ingredientes y empaques usados" yes="Regresarlos al inventario (no se llegó a hornear)" no="Ya se usaron; dejarlos como consumidos" />
      ) : produced ? (
        <YesNo name="return_ingredients" label="Empaques usados" yes="Regresarlos al inventario" no="Ya se usaron; dejarlos como consumidos" />
      ) : null}
      {produced && usedStock ? (
        <YesNo name="return_finished_goods" label="Piezas tomadas de producción por adelantado" yes="Regresarlas a piezas listas" no="Ya no sirven; dejarlas fuera" />
      ) : null}
    </ReasonDialog>
  );
}
