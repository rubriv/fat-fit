"use client";

import { useState } from "react";
import { useFormAction } from "@/components/shared/use-form-action";
import { useFormToast } from "@/components/shared/form-toast";
import { FieldError, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { UNIT_LABELS, compatibleUnits, type Unit } from "@/lib/domain/units";
import { formatMoney } from "@/lib/domain/money";
import { lineTotals } from "@/lib/domain/purchases";
import { addPurchaseItem, cancelPurchase, createPurchase, updatePurchase } from "./actions";
import { TAX_RATES } from "./schemas";

type Header = { purchase_date: string; reference: string | null; discount: number; notes: string | null };

function HeaderFields({ state, defaults }: { state: ReturnType<typeof useFormAction>[0]; defaults: Header }) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="purchase_date">Fecha</Label>
        <Input id="purchase_date" name="purchase_date" type="date" defaultValue={defaults.purchase_date} />
        <FieldError errors={state?.fieldErrors?.purchase_date} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reference">Folio / ticket</Label>
        <Input id="reference" name="reference" defaultValue={defaults.reference ?? ""} placeholder="Opcional" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="discount">Descuento general</Label>
        <Input id="discount" name="discount" inputMode="decimal" defaultValue={defaults.discount || ""} placeholder="0" />
        <FieldError errors={state?.fieldErrors?.discount} />
      </div>
      <div className="col-span-full space-y-1.5">
        <Label htmlFor="notes">Notas</Label>
        <Textarea id="notes" name="notes" rows={2} defaultValue={defaults.notes ?? ""} />
      </div>
    </>
  );
}

export function NewPurchaseForm({ suppliers, today }: { suppliers: { id: string; name: string }[]; today: string }) {
  const [state, form, pending] = useFormAction(createPurchase);
  return (
    <form {...form} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="supplier_id">Proveedor</Label>
        <NativeSelect id="supplier_id" name="supplier_id" defaultValue="">
          <option value="">Elige un proveedor…</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </NativeSelect>
        <FieldError errors={state?.fieldErrors?.supplier_id} />
      </div>
      <HeaderFields state={state} defaults={{ purchase_date: today, reference: null, discount: 0, notes: null }} />
      <FormMessage state={state} />
      <div className="sm:col-span-2"><SubmitButton pending={pending}>Crear compra</SubmitButton></div>
    </form>
  );
}

export function PurchaseHeaderForm({ id, header }: { id: string; header: Header }) {
  const [state, form, pending] = useFormAction(updatePurchase.bind(null, id));
  useFormToast(state);
  return (
    <form {...form} className="grid gap-4" noValidate>
      <HeaderFields state={state} defaults={header} />
      <div><SubmitButton pending={pending} variant="outline">Guardar</SubmitButton></div>
    </form>
  );
}

type Offer = { id: string; ingredient_id: string; label: string; package_qty: number; purchase_unit: Unit; package_price: number; presentation: string };
type IngredientOption = { id: string; name: string; base_unit: Unit };

const MANUAL = "manual";

export function AddPurchaseItemForm({ purchaseId, offers, ingredients, currency }: { purchaseId: string; offers: Offer[]; ingredients: IngredientOption[]; currency: string }) {
  const [source, setSource] = useState(offers.length ? "" : MANUAL);
  const [round, setRound] = useState(0);
  const [ingredientId, setIngredientId] = useState("");
  const [packages, setPackages] = useState("1");
  const [price, setPrice] = useState("");
  const [discount, setDiscount] = useState("");
  const [tax, setTax] = useState("0");
  const [state, form, pending] = useFormAction(addPurchaseItem.bind(null, purchaseId), {
    onSuccess: () => {
      setSource(offers.length ? "" : MANUAL);
      setIngredientId("");
      setPackages("1");
      setPrice("");
      setDiscount("");
      setTax("0");
      setRound((r) => r + 1);
    },
  });
  useFormToast(state);
  const offer = offers.find((o) => o.id === source);
  const manualIngredient = ingredients.find((i) => i.id === ingredientId);
  const n = (v: string) => Number(v.replace(",", ".")) || 0;
  const preview = lineTotals({ packages: n(packages), packagePrice: n(price), discount: n(discount), taxRate: Number(tax) });

  return (
    <form {...form} key={round} className="grid gap-3 sm:grid-cols-4" noValidate aria-label="Agregar a la compra">
      <div className="space-y-1.5 sm:col-span-4">
        <Label htmlFor="item-source">Qué compraste</Label>
        <NativeSelect
          id="item-source"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            const o = offers.find((x) => x.id === e.target.value);
            if (o) setPrice(String(o.package_price));
          }}
        >
          <option value="">Elige…</option>
          {offers.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          <option value={MANUAL}>Otro ingrediente (sin presentación registrada)</option>
        </NativeSelect>
      </div>

      {offer ? (
        <>
          <input type="hidden" name="supplier_ingredient_id" value={offer.id} />
          <input type="hidden" name="ingredient_id" value={offer.ingredient_id} />
          <input type="hidden" name="presentation" value={offer.presentation} />
          <input type="hidden" name="package_qty" value={offer.package_qty} />
          <input type="hidden" name="purchase_unit" value={offer.purchase_unit} />
        </>
      ) : source === MANUAL ? (
        <>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="item-ingredient">Ingrediente</Label>
            <NativeSelect id="item-ingredient" name="ingredient_id" value={ingredientId} onChange={(e) => setIngredientId(e.target.value)}>
              <option value="">Elige…</option>
              {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </NativeSelect>
            <FieldError errors={state?.fieldErrors?.ingredient_id} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-package-qty">Contenido por paquete</Label>
            <Input id="item-package-qty" name="package_qty" inputMode="decimal" defaultValue="1" />
            <FieldError errors={state?.fieldErrors?.package_qty} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-unit">Unidad</Label>
            <NativeSelect key={manualIngredient?.base_unit ?? "none"} id="item-unit" name="purchase_unit" defaultValue={manualIngredient?.base_unit ?? ""} disabled={!manualIngredient}>
              {manualIngredient ? compatibleUnits(manualIngredient.base_unit).map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>) : <option value="">—</option>}
            </NativeSelect>
            <FieldError errors={state?.fieldErrors?.purchase_unit} />
          </div>
        </>
      ) : null}

      {source ? (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="item-packages">Paquetes</Label>
            <Input id="item-packages" name="packages" inputMode="decimal" value={packages} onChange={(e) => setPackages(e.target.value)} />
            <FieldError errors={state?.fieldErrors?.packages} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-price">Precio por paquete</Label>
            <Input id="item-price" name="package_price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
            <FieldError errors={state?.fieldErrors?.package_price} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-discount">Descuento</Label>
            <Input id="item-discount" name="discount" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0" />
            <FieldError errors={state?.fieldErrors?.discount} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-tax">IVA</Label>
            <NativeSelect id="item-tax" name="tax_rate" value={tax} onChange={(e) => setTax(e.target.value)}>
              {TAX_RATES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </NativeSelect>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="item-lot">Lote (opcional)</Label>
            <Input id="item-lot" name="lot_code" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="item-expires">Caduca (opcional)</Label>
            <Input id="item-expires" name="expires_on" type="date" />
            <FieldError errors={state?.fieldErrors?.expires_on} />
          </div>
          <div className="flex items-center justify-between gap-3 sm:col-span-4">
            <p className="text-sm text-muted-foreground" data-testid="line-preview">Importe {formatMoney(preview.total, currency)}</p>
            <Button type="submit" disabled={pending}>Agregar</Button>
          </div>
        </>
      ) : null}
    </form>
  );
}

export function CancelPurchaseDialog({ purchaseId }: { purchaseId: string }) {
  const [open, setOpen] = useState(false);
  const [state, form, pending] = useFormAction(cancelPurchase.bind(null, purchaseId), { onSuccess: () => setOpen(false) });
  useFormToast(state);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Cancelar compra</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>¿Cancelar esta compra?</DialogTitle>
        <DialogDescription>No afecta el inventario porque aún no se recibió. Queda en el historial como cancelada.</DialogDescription>
        <form {...form} className="grid gap-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="cancel-reason">Motivo</Label>
            <Textarea id="cancel-reason" name="reason" rows={2} autoFocus />
            <FieldError errors={state?.fieldErrors?.reason} />
          </div>
          <SubmitButton pending={pending}>Cancelar compra</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
