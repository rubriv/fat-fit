import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { listPurchases, parsePurchaseStatus } from "@/features/purchases/queries";
import { PURCHASE_STATUS_LABEL, PURCHASE_STATUS_VARIANT } from "@/features/purchases/schemas";
import { formatMoney } from "@/lib/domain/money";
import { formatDate } from "@/lib/domain/dates";
import { PageHeader } from "@/components/layout/page-header";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Compras" };

export default async function PurchasesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = parseListParams(sp);
  const state = parsePurchaseStatus(sp.state);
  const { business } = await requireTenant();
  const { rows, total } = await listPurchases(business.id, params, state);
  const filtered = params.q || state !== "all";

  return (
    <>
      <PageHeader title="Compras" description="Lo que compras a tus proveedores. Al recibir una compra entra al inventario y actualiza tus costos." />
      <ListToolbar params={params} placeholder="Buscar proveedor o folio…" newHref="/purchases/new" newLabel="Nueva compra" showStatus={false}>
        <div className="sm:w-40">
          <NativeSelect name="state" defaultValue={state} aria-label="Estado de la compra">
            <option value="all">Todas</option>
            <option value="pending">Pendientes</option>
            <option value="received">Recibidas</option>
            <option value="cancelled">Canceladas</option>
          </NativeSelect>
        </div>
      </ListToolbar>
      <PendingResults>
      {rows.length === 0 ? (
        <EmptyState icon={ShoppingCart} title={filtered ? "Sin resultados" : "Aún no hay compras"} description={filtered ? "Prueba con otro filtro." : "Registra tu primera compra para tener inventario y costos reales."} />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((r) => (
            <Link key={r.id} href={`/purchases/${r.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-accent/50">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.supplier?.name}</p>
                <p className="text-xs text-muted-foreground">{formatDate(r.purchase_date)}{r.reference ? ` · ${r.reference}` : ""}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{formatMoney(r.total, business.currency)}</p>
                <Badge variant={PURCHASE_STATUS_VARIANT[r.status]}>{PURCHASE_STATUS_LABEL[r.status]}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/purchases" extra={state !== "all" ? { state } : undefined} />
      </PendingResults>
    </>
  );
}
