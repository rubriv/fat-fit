import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { IdParams } from "@/lib/page-props";
import { getPurchase } from "@/features/purchases/queries";
import { receivePurchase, removePurchaseItem } from "@/features/purchases/actions";
import { AddPurchaseItemForm, CancelPurchaseDialog, PurchaseHeaderForm } from "@/features/purchases/purchase-forms";
import { PURCHASE_STATUS_LABEL, PURCHASE_STATUS_VARIANT } from "@/features/purchases/schemas";
import { purchaseTotals } from "@/lib/domain/purchases";
import { formatMoney, formatUnitCost } from "@/lib/domain/money";
import { formatDate } from "@/lib/domain/dates";
import { UNIT_LABELS, convertQty, formatQty } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Compra" };

export default async function PurchasePage({ params }: { params: IdParams }) {
  const { id } = await params;
  const { business } = await requireTenant();
  const { purchase, items, offers, ingredients, lotCost } = await getPurchase(business.id, id);
  const cur = business.currency;
  const pending = purchase.status === "pending";
  const totals = purchaseTotals(
    items.map((i) => ({ packages: Number(i.packages), packagePrice: Number(i.package_price), discount: Number(i.discount), taxRate: Number(i.tax_rate) })),
    Number(purchase.discount),
  );

  return (
    <>
      <Link href="/purchases" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Compras
      </Link>
      <PageHeader
        title={`Compra a ${purchase.supplier?.name ?? ""}`}
        description={`${formatDate(purchase.purchase_date)}${purchase.reference ? ` · Folio ${purchase.reference}` : ""}`}
        actions={<Badge variant={PURCHASE_STATUS_VARIANT[purchase.status]} className="text-sm">{PURCHASE_STATUS_LABEL[purchase.status]}</Badge>}
      />

      {purchase.status === "cancelled" ? (
        <p className="mb-4 rounded-xl bg-muted p-3 text-sm">Cancelada el {formatDate(purchase.cancelled_at)}. Motivo: {purchase.cancel_reason}</p>
      ) : null}
      {purchase.status === "received" ? (
        <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
          Recibida el {formatDate(purchase.received_at)}. Ya está en el <Link href="/inventory" className="underline">inventario</Link> y los costos de tus recetas se actualizaron.
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Lo que compraste</CardTitle>
            {pending ? <CardDescription>Puedes cambiar todo mientras la compra esté pendiente.</CardDescription> : null}
          </CardHeader>
          <CardContent className="space-y-4">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay partidas.</p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Partidas">
                {items.map((i) => {
                  const base = i.ingredient ? convertQty(Number(i.packages) * Number(i.package_qty), i.purchase_unit, i.ingredient.base_unit) : 0;
                  const cost = lotCost.get(i.id);
                  return (
                    <li key={i.id} className="flex items-start justify-between gap-3 p-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-medium">{i.ingredient?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {Number(i.packages)} × {i.presentation ?? `${Number(i.package_qty)} ${UNIT_LABELS[i.purchase_unit]}`} a {formatMoney(Number(i.package_price), cur)}
                          {i.ingredient ? ` · ${formatQty(base, i.ingredient.base_unit)}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {Number(i.discount) > 0 ? `Desc. ${formatMoney(Number(i.discount), cur)} · ` : ""}
                          {Number(i.tax_rate) > 0 ? `IVA ${Math.round(Number(i.tax_rate) * 100)}% · ` : ""}
                          {i.lot_code ? `Lote ${i.lot_code} · ` : ""}
                          {i.expires_on ? `Caduca ${formatDate(i.expires_on)}` : ""}
                        </p>
                        {cost !== undefined && i.ingredient ? <p className="text-xs text-emerald-800">Costo real {formatUnitCost(cost, UNIT_LABELS[i.ingredient.base_unit], cur)}</p> : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <p className="font-semibold">{formatMoney(Number(i.total), cur)}</p>
                        {pending ? (
                          <ConfirmAction action={removePurchaseItem.bind(null, purchase.id, i.id)} title="¿Quitar partida?" description={`Se quita ${i.ingredient?.name ?? ""} de la compra.`} confirmLabel="Quitar" triggerLabel={<X aria-label={`Quitar ${i.ingredient?.name ?? ""}`} />} variant="ghost" size="sm" />
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {pending ? (
              <div className="rounded-xl bg-muted/50 p-4">
                <AddPurchaseItemForm purchaseId={purchase.id} offers={offers} ingredients={ingredients} currency={cur} />
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Total</CardTitle></CardHeader>
            <CardContent>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(totals.subtotal, cur)}</dd></div>
                {totals.discount > 0 ? <div className="flex justify-between"><dt>Descuento general</dt><dd>−{formatMoney(totals.discount, cur)}</dd></div> : null}
                <div className="flex justify-between"><dt>IVA</dt><dd>{formatMoney(totals.tax, cur)}</dd></div>
                <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd data-testid="purchase-total">{formatMoney(totals.total, cur)}</dd></div>
              </dl>
              {pending ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <ConfirmAction
                    action={receivePurchase.bind(null, purchase.id)}
                    title="¿Recibir la compra?"
                    description="Entra al inventario con su costo real y ya no se podrá editar. Si algo viene mal después, se corrige con un ajuste o devolución."
                    confirmLabel="Recibir"
                    triggerLabel="Recibir compra"
                    variant="default"
                  />
                  <CancelPurchaseDialog purchaseId={purchase.id} />
                </div>
              ) : null}
            </CardContent>
          </Card>
          {pending ? (
            <Card>
              <CardHeader><CardTitle>Datos de la compra</CardTitle></CardHeader>
              <CardContent>
                <PurchaseHeaderForm id={purchase.id} header={{ purchase_date: purchase.purchase_date, reference: purchase.reference, discount: Number(purchase.discount), notes: purchase.notes }} />
              </CardContent>
            </Card>
          ) : purchase.notes ? (
            <Card><CardContent className="pt-5 text-sm">{purchase.notes}</CardContent></Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
