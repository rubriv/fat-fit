import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { IdParams } from "@/lib/page-props";
import { getOrder, getProductionNeeds, listCustomerOptions, listVariantOptions } from "@/features/orders/queries";
import { deliverOrder, removeOrderItem } from "@/features/orders/actions";
import { AddOrderItemForm, CancelOrderDialog, OrderHeaderForm, ProduceOrderButton } from "@/features/orders/order-forms";
import { ORDER_STATUS_LABEL, ORDER_STATUS_VARIANT } from "@/features/orders/schemas";
import { getOrderPayments } from "@/features/payments/queries";
import { PaymentForm, VoidPaymentDialog } from "@/features/payments/payment-forms";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, PAYMENT_STATUS_VARIANT } from "@/features/payments/schemas";
import { getOrderInvoice } from "@/features/invoices/queries";
import { InvoiceFiles, InvoiceForm } from "@/features/invoices/invoice-form";
import { INVOICE_STATUS_LABEL, INVOICE_STATUS_VARIANT } from "@/features/invoices/schemas";
import { formatMoney } from "@/lib/domain/money";
import { formatDate, formatDateTime, isoToZonedInput } from "@/lib/domain/dates";
import { formatQty } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Pedido" };

export default async function OrderPage({ params }: { params: IdParams }) {
  const { id } = await params;
  const { business } = await requireTenant();
  const { order, items, totals, fulfillments } = await getOrder(business.id, id);
  const pending = order.status === "pending";
  const produced = order.status === "produced";
  const [customers, variants, needs, pay, inv] = await Promise.all([
    order.status === "cancelled" || order.status === "delivered" ? Promise.resolve([]) : listCustomerOptions(business.id),
    pending ? listVariantOptions(business.id) : Promise.resolve([]),
    pending ? getProductionNeeds(order.id) : Promise.resolve(null),
    getOrderPayments(order.id),
    getOrderInvoice(order.id, order.customer_id),
  ]);
  const balance = Number(pay.balance?.balance ?? 0);
  const paymentStatus = pay.balance?.payment_status ?? "unpaid";

  const cur = business.currency;
  const tz = business.timezone;
  const now = isoToZonedInput(new Date().toISOString(), tz);
  const total = Number(totals?.total ?? 0);
  const cost = Number(totals?.cost ?? 0);
  const short = needs?.ingredients.filter((i) => i.shortage > 0) ?? [];
  const usedStock = fulfillments.some((f) => Number(f.from_stock_qty) > 0);
  const hasBatches = fulfillments.some((f) => f.batch_id);

  return (
    <>
      <Link href="/orders" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Pedidos
      </Link>
      <PageHeader
        title={`Pedido #${order.order_number}`}
        description={`${order.customer?.name ?? "Sin cliente"} · ${order.delivery_at ? `entrega ${formatDateTime(order.delivery_at, tz)}` : "sin fecha de entrega"}`}
        actions={<Badge variant={ORDER_STATUS_VARIANT[order.status]} className="text-sm">{ORDER_STATUS_LABEL[order.status]}</Badge>}
      />
      {order.status === "cancelled" ? (
        <p className="mb-4 rounded-xl bg-muted p-3 text-sm">
          Cancelado el {formatDate(order.cancelled_at)}. Motivo: {order.cancel_reason}
          {order.cancel_returned_ingredients !== null ? ` · Ingredientes ${order.cancel_returned_ingredients ? "regresados" : "quedaron como consumidos"}` : ""}
          {order.cancel_returned_finished_goods !== null && usedStock ? ` · Piezas ${order.cancel_returned_finished_goods ? "regresadas" : "fuera de inventario"}` : ""}
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Productos</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aún no hay productos en el pedido.</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Productos del pedido">
                  {items.map((i) => {
                    const label = `${i.variant?.product?.name ?? ""} · ${i.variant?.name ?? ""}`;
                    return (
                      <li key={i.id} className="flex items-start justify-between gap-3 p-3">
                        <div className="min-w-0">
                          <p className="font-medium">{Number(i.quantity)} × {label}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatMoney(Number(i.unit_price), cur)} c/u{Number(i.discount) > 0 ? ` · desc. ${formatMoney(Number(i.discount), cur)}` : ""} · {Number(i.product_units)} {i.variant?.product?.unit_label}s
                            {i.cost_snapshot !== null ? ` · costo ${formatMoney(Number(i.cost_snapshot), cur)}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <p className="font-semibold">{formatMoney(Number(i.line_total), cur)}</p>
                          {pending ? <ConfirmAction action={removeOrderItem.bind(null, order.id, i.id)} title="¿Quitar del pedido?" description={label} confirmLabel="Quitar" triggerLabel={<X aria-label={`Quitar ${label}`} />} variant="ghost" size="sm" /> : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {pending ? <div className="rounded-xl bg-muted/50 p-4"><AddOrderItemForm orderId={order.id} variants={variants} currency={cur} /></div> : null}
            </CardContent>
          </Card>

          {pending && needs && needs.products.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Para producirlo</CardTitle>
                <CardDescription>Se usan primero las piezas listas; lo demás se produce con la receta activa.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ul className="space-y-1" aria-label="Piezas del pedido">
                  {needs.products.map((p) => (
                    <li key={p.product_id} className="flex justify-between gap-2">
                      <span>{p.name}: {p.units}</span>
                      <span className="text-muted-foreground">{p.fromStock > 0 ? `${p.fromStock} listas · ` : ""}{p.toProduce > 0 ? `producir ${p.toProduce}` : "nada que producir"}</span>
                    </li>
                  ))}
                </ul>
                {needs.ingredients.length ? (
                  <table className="w-full" aria-label="Insumos necesarios">
                    <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-1 font-medium">Insumo</th><th className="text-right font-medium">Necesitas</th><th className="text-right font-medium">Tienes</th></tr></thead>
                    <tbody>
                      {needs.ingredients.map((n) => (
                        <tr key={n.ingredient_id} className="border-t border-border">
                          <td className="py-1">{n.name}</td>
                          <td className="text-right">{formatQty(n.required, n.unit)}</td>
                          <td className={`text-right ${n.shortage > 0 ? "font-medium text-destructive" : ""}`}>{formatQty(n.available, n.unit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
                {short.length ? <p className="rounded-xl bg-red-50 p-3 text-red-900">No alcanza: {short.map((s) => s.name).join(", ")}. <Link className="underline" href="/purchases/new">Registra una compra</Link>.</p> : null}
              </CardContent>
            </Card>
          ) : null}

          {fulfillments.length ? (
            <Card>
              <CardHeader><CardTitle>Cómo se surtió</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm" aria-label="Surtido">
                  {fulfillments.map((f) => (
                    <li key={`${f.product_id}-${f.batch_id ?? "stock"}`} className="flex justify-between gap-2">
                      <span>
                        {Number(f.from_stock_qty) > 0 ? `${Number(f.from_stock_qty)} de piezas listas` : ""}
                        {Number(f.from_stock_qty) > 0 && f.batch_id ? " + " : ""}
                        {f.batch_id ? <Link className="underline" href={`/production/${f.batch_id}`}>{Number(f.produced_qty)} en la tanda #{f.batch?.batch_number}</Link> : null}
                      </span>
                      <span className="text-muted-foreground">{formatMoney(Number(f.cost), cur)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Total</CardTitle></CardHeader>
            <CardContent>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(Number(totals?.subtotal ?? 0), cur)}</dd></div>
                {Number(order.discount) > 0 ? <div className="flex justify-between"><dt>Descuento</dt><dd>−{formatMoney(Number(order.discount), cur)}</dd></div> : null}
                <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd data-testid="order-total">{formatMoney(total, cur)}</dd></div>
                {order.status !== "pending" && cost > 0 ? (
                  <>
                    <div className="flex justify-between text-muted-foreground"><dt>Costo real</dt><dd data-testid="order-cost">{formatMoney(cost, cur)}</dd></div>
                    <div className="flex justify-between font-medium"><dt>Utilidad</dt><dd data-testid="order-profit">{formatMoney(total - cost, cur)}{total > 0 ? ` (${Math.round(((total - cost) / total) * 100)}%)` : ""}</dd></div>
                  </>
                ) : null}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                {pending ? <ProduceOrderButton orderId={order.id} canUseStock={(needs?.products ?? []).some((p) => p.fromStock > 0)} blocked={items.length === 0 || short.length > 0} /> : null}
                {produced ? (
                  <ConfirmAction action={deliverOrder.bind(null, order.id)} title="¿Marcar como entregado?" description="El cobro se registra aparte; puedes tener pedidos entregados con saldo pendiente." confirmLabel="Entregado" triggerLabel="Marcar como entregado" variant="default" />
                ) : null}
                {pending || produced ? <CancelOrderDialog orderId={order.id} produced={produced} usedStock={usedStock} producedBatches={hasBatches} /> : null}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Cobro</CardTitle>
              {total > 0 ? <Badge variant={PAYMENT_STATUS_VARIANT[paymentStatus]}>{PAYMENT_STATUS_LABEL[paymentStatus]}</Badge> : null}
            </CardHeader>
            <CardContent className="space-y-3">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt>Pagado</dt><dd>{formatMoney(Number(pay.balance?.paid ?? 0), cur)}</dd></div>
                <div className="flex justify-between font-semibold"><dt>Saldo</dt><dd data-testid="order-balance">{formatMoney(balance, cur)}</dd></div>
              </dl>
              {pay.payments.length ? (
                <ul className="divide-y divide-border text-sm" aria-label="Pagos">
                  {pay.payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                      <div className={p.voided_at ? "text-muted-foreground line-through" : ""}>
                        <p>{formatMoney(Number(p.amount), cur)} · {PAYMENT_METHOD_LABEL[p.method]}</p>
                        <p className="text-xs">{formatDateTime(p.paid_at, tz)}{p.reference ? ` · ${p.reference}` : ""}</p>
                        {p.voided_at ? <p className="text-xs no-underline">Anulado: {p.void_reason}</p> : null}
                      </div>
                      {p.voided_at ? null : <VoidPaymentDialog orderId={order.id} paymentId={p.id} />}
                    </li>
                  ))}
                </ul>
              ) : null}
              {order.status !== "cancelled" && balance > 0 ? <div className="border-t border-border pt-3"><PaymentForm orderId={order.id} balance={balance} now={now} /></div> : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Factura</CardTitle>
              {inv.invoice?.invoice_required ? <Badge variant={INVOICE_STATUS_VARIANT[inv.invoice.status]}>{INVOICE_STATUS_LABEL[inv.invoice.status]}</Badge> : null}
            </CardHeader>
            <CardContent className="space-y-3">
              <InvoiceForm orderId={order.id} invoice={inv.invoice} profiles={inv.profiles} customerHref={order.customer_id ? `/customers/${order.customer_id}` : null} />
              {inv.invoice?.invoice_required ? <InvoiceFiles orderId={order.id} businessId={business.id} xmlUrl={inv.xmlUrl} pdfUrl={inv.pdfUrl} /> : null}
            </CardContent>
          </Card>
          {pending || produced ? (
            <Card>
              <CardHeader>
                <CardTitle>Datos del pedido</CardTitle>
                {produced ? <CardDescription>Ya producido: solo cambian la entrega y las notas.</CardDescription> : null}
              </CardHeader>
              <CardContent>
                <OrderHeaderForm id={order.id} customers={customers} late={produced} header={{ customer_id: order.customer_id, delivery_at: isoToZonedInput(order.delivery_at, tz), discount: Number(order.discount), notes: order.notes }} />
              </CardContent>
            </Card>
          ) : order.notes ? (
            <Card><CardContent className="pt-5 text-sm">{order.notes}</CardContent></Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
