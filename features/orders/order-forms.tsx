"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Pencil, Plus, StickyNote, Trash2 } from "lucide-react";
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

type Line = { key: number; variant_id: string; label: string; quantity: number; unit_price: number; notes: string };

const toNumber = (v: string) => Number(v.replace(",", ".")) || 0;

/** One screen for a new order: customer, delivery, products and notes, created together. */
export function NewOrderForm({ customers, variants, currency }: { customers: { id: string; name: string }[]; variants: VariantOption[]; currency: string }) {
  const [state, form, pending] = useFormAction(createOrder);
  const [lines, setLines] = useState<Line[]>([]);
  const [nextKey, setNextKey] = useState(1);
  const [variantId, setVariantId] = useState("");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [lineError, setLineError] = useState<string | null>(null);
  const [discount, setDiscount] = useState("");

  const subtotal = lines.reduce((s, l) => s + l.quantity * l.unit_price, 0);
  const total = Math.max(0, subtotal - toNumber(discount));
  const itemsJson = JSON.stringify(lines.map(({ variant_id, quantity, unit_price, notes }) => ({ variant_id, quantity, unit_price, discount: 0, notes })));

  function resetEntry() {
    setEditing(null);
    setVariantId("");
    setQty("1");
    setPrice("");
    setNote("");
    setLineError(null);
  }

  function saveLine() {
    const v = variants.find((x) => x.id === variantId);
    const q = toNumber(qty);
    const p = toNumber(price);
    const n = note.trim();
    if (!v) return setLineError("Elige un producto.");
    if (q <= 0) return setLineError("La cantidad debe ser mayor a 0.");
    if (price.trim() === "" || p < 0) return setLineError("Escribe el precio.");
    if (n.length > 300) return setLineError("La nota es muy larga (máximo 300 caracteres).");
    const line = { variant_id: v.id, label: v.label, quantity: q, unit_price: p, notes: n };
    if (editing !== null) {
      setLines((ls) => ls.map((l) => (l.key === editing ? { ...l, ...line } : l)));
    } else {
      setLines((ls) => {
        // Same product, price and note: add to the existing line instead of repeating it.
        const same = ls.find((l) => l.variant_id === v.id && l.unit_price === p && l.notes === n);
        if (same) return ls.map((l) => (l === same ? { ...l, quantity: l.quantity + q } : l));
        return [...ls, { key: nextKey, ...line }];
      });
      setNextKey((k) => k + 1);
    }
    resetEntry();
  }

  function editLine(l: Line) {
    setEditing(l.key);
    setVariantId(l.variant_id);
    setQty(String(l.quantity));
    setPrice(String(l.unit_price));
    setNote(l.notes);
    setLineError(null);
    document.getElementById("no-variant")?.focus();
  }

  const e = state?.fieldErrors;
  return (
    <form {...form} className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]" noValidate>
      <input type="hidden" name="items" value={itemsJson} />
      <input type="hidden" name="discount" value={discount} />
      <div className="flex min-w-0 flex-col gap-4">
        <section className="rounded-[14px] border border-border bg-card p-4 sm:p-6">
          <h2 className="mb-4 text-[17px] font-bold">Cliente y entrega</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="customer_name">Cliente</Label>
              <CustomerCombobox customers={customers} defaultId={null} defaultName={null} invalid={!!e?.customer_name} />
              <FieldError errors={e?.customer_name} />
              <FieldError errors={e?.customer_id} />
              <p className="text-xs text-muted-foreground">¿Cliente frecuente? <Link className="font-semibold text-primary-ink underline" href="/customers/new">Dalo de alta</Link> para guardar su teléfono y datos fiscales.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivery_at">Entrega</Label>
              <Input id="delivery_at" name="delivery_at" type="datetime-local" />
              <p className="text-xs text-muted-foreground">Opcional. Ordena tus entregas en Inicio.</p>
              <FieldError errors={e?.delivery_at} />
            </div>
          </div>
        </section>

        <section className="rounded-[14px] border border-border bg-card p-4 sm:p-6">
          <h2 className="mb-4 text-[17px] font-bold">Productos</h2>
          {variants.length === 0 ? (
            <p className="rounded-[10px] bg-subtle p-4 text-sm leading-relaxed text-muted-foreground">
              Tus productos aún no tienen presentaciones con precio. <Link className="font-semibold text-primary-ink underline" href="/products">Agrega una en Productos</Link> para poder venderlos.
            </p>
          ) : (
            <>
              {lines.length ? (
                <ul className="mb-4 divide-y divide-border rounded-xl border border-border" aria-label="Productos del pedido">
                  {lines.map((l) => (
                    <li key={l.key} className={`flex items-center gap-2 py-2.5 pl-3 pr-1.5 sm:pl-4 ${editing === l.key ? "bg-accent shadow-[inset_3px_0_0_var(--ink)]" : ""}`}>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{l.quantity} × {l.label}</p>
                        <p className="text-xs text-muted-foreground">{formatMoney(l.unit_price, currency)} c/u</p>
                        {l.notes ? <p className="mt-1 flex items-start gap-1.5 text-[13px] text-ink-soft"><StickyNote className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />{l.notes}</p> : null}
                      </div>
                      <p className="px-2 text-sm font-semibold">{formatMoney(l.quantity * l.unit_price, currency)}</p>
                      <Button type="button" variant="ghost" size="icon" className="size-9 md:size-9" aria-label={`Editar ${l.label}`} title="Editar" onClick={() => editLine(l)}>
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 hover:bg-destructive-soft hover:text-destructive md:size-9"
                        aria-label={`Quitar ${l.label}`}
                        title="Quitar"
                        onClick={() => {
                          setLines((ls) => ls.filter((x) => x.key !== l.key));
                          if (editing === l.key) resetEntry();
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="@container">
              <div
                role="group"
                aria-label={editing !== null ? "Editar producto" : "Agregar producto"}
                className="grid gap-3 rounded-xl border border-dashed border-[#d9d2ca] bg-subtle p-3 @lg:grid-cols-[minmax(0,1fr)_5.5rem_7.5rem] @lg:items-end @lg:p-4"
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" && ev.target instanceof HTMLInputElement) {
                    ev.preventDefault();
                    saveLine();
                  }
                  if (ev.key === "Escape" && editing !== null) resetEntry();
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="no-variant">Producto</Label>
                  <NativeSelect
                    id="no-variant"
                    value={variantId}
                    onChange={(ev) => {
                      setVariantId(ev.target.value);
                      const v = variants.find((x) => x.id === ev.target.value);
                      if (v) setPrice(String(v.price));
                    }}
                  >
                    <option value="">Elige…</option>
                    {variants.map((v) => <option key={v.id} value={v.id}>{v.label} · {formatMoney(v.price, currency)}</option>)}
                  </NativeSelect>
                </div>
                <div className="grid grid-cols-2 gap-3 @lg:contents">
                  <div className="space-y-2">
                    <Label htmlFor="no-qty">Cantidad</Label>
                    <Input id="no-qty" inputMode="decimal" value={qty} onChange={(ev) => setQty(ev.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="no-price">Precio</Label>
                    <Input id="no-price" inputMode="decimal" value={price} onChange={(ev) => setPrice(ev.target.value)} />
                  </div>
                </div>
                <div className={`space-y-2 ${editing !== null ? "@lg:col-span-3" : "@lg:col-span-2"}`}>
                  <Label htmlFor="no-note">Nota <span className="font-medium text-muted-foreground">· opcional</span></Label>
                  <Input id="no-note" value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={300} placeholder="Ej. sin nuez, con moño rojo" />
                </div>
                {editing !== null ? (
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3 @lg:col-span-3">
                    <span className="mr-auto hidden text-[13px] text-muted-foreground @md:inline">Editando producto</span>
                    <Button type="button" variant="outline" onClick={resetEntry}>Cancelar</Button>
                    <Button type="button" onClick={saveLine}><Check /> Guardar cambios</Button>
                  </div>
                ) : (
                  <Button type="button" variant="outline" className="w-full @lg:self-end" onClick={saveLine}><Plus /> Agregar</Button>
                )}
                {lineError ? <p className="text-xs text-destructive @lg:col-span-3" role="alert">{lineError}</p> : null}
              </div>
              </div>
            </>
          )}
          <div className="mt-2"><FieldError errors={e?.items} /></div>
        </section>

        <section className="rounded-[14px] border border-border bg-card p-4 sm:p-6">
          <Label htmlFor="order-notes" className="mb-3 text-[17px] font-bold">Notas</Label>
          <Textarea id="order-notes" name="notes" rows={3} placeholder="Ej. dedicatoria, dirección, alergias" />
        </section>
      </div>

      <aside className="flex flex-col gap-3 rounded-[14px] border border-border bg-card p-4 text-sm sm:p-6 xl:sticky xl:top-6">
        <h2 className="mb-1 text-[17px] font-bold">Resumen</h2>
        <div className="flex justify-between"><span className="text-muted-foreground">Productos</span><span>{lines.reduce((s, l) => s + l.quantity, 0)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatMoney(subtotal, currency)}</span></div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="order-discount" className="font-normal text-muted-foreground">Descuento</Label>
          <Input id="order-discount" inputMode="decimal" value={discount} onChange={(ev) => setDiscount(ev.target.value)} placeholder="0" className="w-28 text-right" aria-invalid={!!e?.discount || undefined} />
        </div>
        <FieldError errors={e?.discount} />
        <div className="mt-1 flex items-baseline justify-between border-t border-border pt-3">
          <span className="font-bold">Total</span>
          <span className="text-2xl font-extrabold" data-testid="new-order-total">{formatMoney(total, currency)}</span>
        </div>
        <FormMessage state={state} />
        <SubmitButton pending={pending} className="mt-2 w-full">Crear pedido</SubmitButton>
        <Button asChild variant="ghost" className="w-full"><Link href="/orders">Cancelar</Link></Button>
      </aside>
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
  const [note, setNote] = useState("");
  const [round, setRound] = useState(0);
  const [state, form, pending] = useFormAction(addOrderItem.bind(null, orderId), {
    onSuccess: () => {
      setVariantId("");
      setQty("1");
      setPrice("");
      setDiscount("");
      setNote("");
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
      <div className="space-y-1.5 sm:col-span-4">
        <Label htmlFor="order-item-note">Nota <span className="font-medium text-muted-foreground">· opcional</span></Label>
        <Input id="order-item-note" name="notes" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Ej. sin nuez, con moño rojo" />
        <FieldError errors={state?.fieldErrors?.notes} />
      </div>
      <div className="flex items-end justify-between gap-2">
        <p className="text-sm text-muted-foreground" data-testid="item-preview">{formatMoney(Math.max(0, n(qty) * n(price) - n(discount)), currency)}</p>
        <Button type="submit" disabled={pending}>Agregar</Button>
      </div>
    </form>
  );
}

/**
 * Produce an order. When ingredients are short it still opens, warns, and — if the
 * business allows negative inventory and the user may authorize it — produces anyway.
 */
export function ProduceOrderButton({
  orderId, canUseStock, blocked, shortages = [], canGoNegative = false, isManager = false,
}: {
  orderId: string;
  canUseStock: boolean;
  blocked: boolean;
  shortages?: { name: string; missing: string }[];
  canGoNegative?: boolean;
  isManager?: boolean;
}) {
  const [useStock, setUseStock] = useState(true);
  const [pending, start] = useTransition();
  const short = shortages.length > 0;
  const allowed = !short || canGoNegative;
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
        {short ? (
          <div role="alert" className="space-y-2 rounded-xl border border-[#f3e0b5] bg-warning-soft p-3 text-sm text-[#5c3b00]">
            <p className="flex items-center gap-2 font-bold"><AlertTriangle className="size-4 shrink-0" /> No alcanzan los ingredientes</p>
            <ul className="space-y-0.5 text-[13px]">
              {shortages.slice(0, 6).map((s) => <li key={s.name}>{s.name}: faltan {s.missing}</li>)}
              {shortages.length > 6 ? <li>y {shortages.length - 6} más</li> : null}
            </ul>
            <p className="text-[13px]">
              {canGoNegative
                ? "Si lo produces de todos modos, esos insumos quedan en negativo hasta que registres la compra."
                : isManager
                  ? <>Para producirlo así, activa “Permitir inventario negativo” en <Link href="/settings" className="font-semibold underline">Ajustes</Link>.</>
                  : "Pide al dueño que lo autorice o registra primero la compra."}
            </p>
          </div>
        ) : null}
        {canUseStock ? (
          <label className="flex items-start gap-2 rounded-xl border border-border p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4" checked={useStock} onChange={(e) => setUseStock(e.target.checked)} />
            <span>Usar primero las piezas que ya tengo listas (producción por adelantado).</span>
          </label>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          {allowed ? (
            <AlertDialogAction
              onClick={() =>
                start(async () => {
                  const res = await produceOrder(orderId, canUseStock && useStock, short);
                  if (res?.message) (res.ok ? toast.success : toast.error)(res.message);
                })
              }
            >
              {short ? "Producir de todos modos" : "Producir"}
            </AlertDialogAction>
          ) : null}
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
