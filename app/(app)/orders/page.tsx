import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { listOrders } from "@/features/orders/queries";
import { ORDER_STATUS_LABEL, ORDER_STATUS_VARIANT, parseOrderStatus } from "@/features/orders/schemas";
import { PAYMENT_STATUS_LABEL, PAYMENT_STATUS_VARIANT } from "@/features/payments/schemas";
import { formatMoney } from "@/lib/domain/money";
import { formatDateTime } from "@/lib/domain/dates";
import { PageHeader } from "@/components/layout/page-header";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Pedidos" };

const STATE_TABS = [
  { value: "open", label: "Por entregar" },
  { value: "pending", label: "Pendientes" },
  { value: "produced", label: "Producidos" },
  { value: "delivered", label: "Entregados" },
  { value: "cancelled", label: "Cancelados" },
  { value: "all", label: "Todos" },
] as const;

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = parseListParams(sp);
  const state = parseOrderStatus(sp.state);
  const { business } = await requireTenant();
  const { rows, total } = await listOrders(business.id, params, state);
  const filtered = params.q || state !== "open";
  const nowIso = new Date().toISOString();

  return (
    <>
      <PageHeader
        title="Pedidos"
        description="Ordenados por fecha de entrega."
        actions={<Button asChild><Link href="/orders/new"><Plus /> Nuevo pedido</Link></Button>}
      />
      <nav aria-label="Estado del pedido" className="-mx-4 mb-4 overflow-x-auto border-b border-border px-4 md:mx-0 md:px-0">
        <ul className="flex gap-6">
          {STATE_TABS.map((t) => {
            const on = t.value === state;
            const qs = new URLSearchParams();
            if (t.value !== "open") qs.set("state", t.value);
            if (params.q) qs.set("q", params.q);
            const href = qs.size ? `/orders?${qs.toString()}` : "/orders";
            return (
              <li key={t.value}>
                <Link href={href} aria-current={on ? "page" : undefined} className={`-mb-px flex h-10 items-center whitespace-nowrap border-b-2 text-sm ${on ? "border-primary font-bold text-foreground" : "border-transparent font-medium text-muted-foreground hover:text-foreground"}`}>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <ListToolbar params={params} placeholder="Buscar cliente o #pedido…" showStatus={false}>
        {state !== "open" ? <input type="hidden" name="state" value={state} /> : null}
      </ListToolbar>
      <PendingResults>
      {rows.length === 0 ? (
        <EmptyState icon={ClipboardList} title={filtered ? "Sin resultados" : "No hay pedidos por entregar"} description={filtered ? "Prueba con otro filtro." : "Captura un pedido para empezar."} />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="whitespace-nowrap bg-subtle text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Pedido</th>
                <th scope="col" className="hidden px-3 py-3 font-semibold md:table-cell">Entrega</th>
                <th scope="col" className="hidden px-3 py-3 text-right font-semibold sm:table-cell">Total</th>
                <th scope="col" className="hidden px-3 py-3 font-semibold lg:table-cell">Cobro</th>
                <th scope="col" className="py-3 pl-3 pr-4 text-right font-semibold sm:pr-5">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {rows.map((o) => {
                const late = o.delivery_at != null && (o.status === "pending" || o.status === "produced") && o.delivery_at < nowIso;
                const when = o.delivery_at ? formatDateTime(o.delivery_at, business.timezone) : "Sin fecha de entrega";
                const showPay = o.status !== "cancelled" && o.total > 0;
                return (
                  <tr key={o.id} className="relative hover:bg-subtle">
                    <th scope="row" className="px-4 py-3 text-left font-normal sm:px-5">
                      <Link href={`/orders/${o.id}`} className="block font-semibold after:absolute after:inset-0">
                        <span className="text-muted-foreground">#{o.order_number}</span> · {o.customer?.name ?? "Sin cliente"}
                      </Link>
                      <span className={`block text-xs md:hidden ${late ? "font-semibold text-destructive" : "text-muted-foreground"}`}>{when}{late ? " · atrasado" : ""}</span>
                      <span className="block text-xs text-muted-foreground sm:hidden">{formatMoney(o.total, business.currency)}</span>
                    </th>
                    <td className="hidden px-3 py-3 md:table-cell">
                      <span className={o.delivery_at ? "font-medium" : "text-muted-foreground"}>{when}</span>
                      {late ? <span className="block text-xs font-semibold text-destructive">Atrasado</span> : null}
                    </td>
                    <td className="hidden px-3 py-3 text-right font-semibold sm:table-cell">{formatMoney(o.total, business.currency)}</td>
                    <td className="hidden px-3 py-3 lg:table-cell">{showPay ? <Badge variant={PAYMENT_STATUS_VARIANT[o.payment_status]}>{PAYMENT_STATUS_LABEL[o.payment_status]}</Badge> : <span className="text-muted-foreground">—</span>}</td>
                    <td className="py-3 pl-3 pr-4 text-right sm:pr-5">
                      <span className="inline-flex flex-col items-end gap-1">
                        <Badge variant={ORDER_STATUS_VARIANT[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                        {showPay ? <span className="lg:hidden"><Badge variant={PAYMENT_STATUS_VARIANT[o.payment_status]}>{PAYMENT_STATUS_LABEL[o.payment_status]}</Badge></span> : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/orders" extra={state !== "open" ? { state } : undefined} />
      </PendingResults>
    </>
  );
}
