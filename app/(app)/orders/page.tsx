import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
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
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Pedidos" };

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = parseListParams(sp);
  const state = parseOrderStatus(sp.state);
  const { business } = await requireTenant();
  const { rows, total } = await listOrders(business.id, params, state);
  const filtered = params.q || state !== "open";

  return (
    <>
      <PageHeader title="Pedidos" description="Pendientes y producidos, ordenados por fecha de entrega." />
      <ListToolbar params={params} placeholder="Buscar cliente o #pedido…" newHref="/orders/new" newLabel="Nuevo pedido" showStatus={false}>
        <div className="sm:w-44">
          <NativeSelect name="state" defaultValue={state} aria-label="Estado del pedido">
            <option value="open">Por entregar</option>
            <option value="pending">Pendientes</option>
            <option value="produced">Producidos</option>
            <option value="delivered">Entregados</option>
            <option value="cancelled">Cancelados</option>
            <option value="all">Todos</option>
          </NativeSelect>
        </div>
      </ListToolbar>
      {rows.length === 0 ? (
        <EmptyState icon={ClipboardList} title={filtered ? "Sin resultados" : "No hay pedidos por entregar"} description={filtered ? "Prueba con otro filtro." : "Captura un pedido para empezar."} />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((o) => (
            <Link key={o.id} href={`/orders/${o.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-accent/50">
              <div className="min-w-0">
                <p className="truncate font-medium">#{o.order_number} · {o.customer?.name ?? "Sin cliente"}</p>
                <p className="text-xs text-muted-foreground">{o.delivery_at ? `Entrega ${formatDateTime(o.delivery_at, business.timezone)}` : "Sin fecha de entrega"}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{formatMoney(o.total, business.currency)}</p>
                <div className="flex justify-end gap-1">
                  {o.status !== "cancelled" && o.total > 0 ? <Badge variant={PAYMENT_STATUS_VARIANT[o.payment_status]}>{PAYMENT_STATUS_LABEL[o.payment_status]}</Badge> : null}
                  <Badge variant={ORDER_STATUS_VARIANT[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                </div>
              </div>
            </Link>
          ))}
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/orders" extra={state !== "open" ? { state } : undefined} />
    </>
  );
}
