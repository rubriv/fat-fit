import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Boxes, CalendarClock } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { inventoryAlerts, listStock } from "@/features/inventory/queries";
import { EXPIRY_WARNING_DAYS, parseStockFilter } from "@/features/inventory/schemas";
import { INGREDIENT_KIND_LABEL } from "@/features/ingredients/schemas";
import { formatQty } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Inventario" };

function expiryText(days: number) {
  if (days < 0) return `caducó hace ${-days} día${days === -1 ? "" : "s"}`;
  if (days === 0) return "caduca hoy";
  return `caduca en ${days} día${days === 1 ? "" : "s"}`;
}

export default async function InventoryPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = parseListParams(sp);
  const filter = parseStockFilter(sp.show);
  const { business } = await requireTenant();
  const [{ rows, total }, alerts] = await Promise.all([listStock(business.id, params, filter), inventoryAlerts(business.id)]);

  return (
    <>
      <PageHeader title="Inventario" description="Existencias calculadas a partir de cada movimiento. Para corregir, registra un ajuste." />

      {alerts.low.length || alerts.expiring.length ? (
        <div className="mb-4 grid gap-4 md:grid-cols-2">
          {alerts.low.length ? (
            <Card className="bg-warning-soft/70">
              <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="size-4 text-warning" /> Stock bajo ({alerts.low.length})</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm" aria-label="Stock bajo">
                  {alerts.low.slice(0, 6).map((r) => (
                    <li key={r.ingredient_id} className="flex justify-between gap-2">
                      <Link className="hover:underline" href={`/inventory/${r.ingredient_id}`}>{r.name}</Link>
                      <span className="text-muted-foreground">{formatQty(r.quantity, r.base_unit)} / mín. {formatQty(r.min_stock, r.base_unit)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
          {alerts.expiring.length ? (
            <Card className="bg-primary-soft/70">
              <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="size-4 text-destructive" /> Por caducar ({alerts.expiring.length})</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm" aria-label="Por caducar">
                  {alerts.expiring.slice(0, 6).map((r) => (
                    <li key={r.lot_id} className="flex justify-between gap-2">
                      <Link className="hover:underline" href={`/inventory/${r.ingredient_id}`}>{r.ingredient_name}{r.lot_code ? ` · ${r.lot_code}` : ""}</Link>
                      <span className={r.days_left < 0 ? "font-medium text-destructive" : "text-muted-foreground"}>{expiryText(r.days_left)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : null}

      <ListToolbar params={params} placeholder="Buscar ingrediente…" showStatus={false} newHref="/purchases/new" newLabel="Registrar compra">
        <div className="sm:w-48">
          <NativeSelect name="show" defaultValue={filter} aria-label="Mostrar">
            <option value="all">Todo</option>
            <option value="low">Stock bajo</option>
            <option value="expiring">Por caducar ({EXPIRY_WARNING_DAYS} días)</option>
          </NativeSelect>
        </div>
      </ListToolbar>

      <PendingResults>
      {rows.length === 0 ? (
        <EmptyState icon={Boxes} title={params.q || filter !== "all" ? "Sin resultados" : "Aún no hay ingredientes"} description={params.q || filter !== "all" ? "Prueba con otro filtro." : "Da de alta ingredientes y registra una compra para tener existencias."} />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((r) => (
            <Link key={r.ingredient_id} href={`/inventory/${r.ingredient_id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-accent/50">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.kind ? INGREDIENT_KIND_LABEL[r.kind] : ""}{r.min_stock > 0 ? ` · mín. ${formatQty(r.min_stock, r.base_unit)}` : ""}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold" data-testid="stock-qty">{formatQty(r.quantity, r.base_unit)}</p>
                {r.is_low_stock && r.min_stock > 0 ? <Badge variant="warning">Stock bajo</Badge> : null}
              </div>
            </Link>
          ))}
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/inventory" extra={filter !== "all" ? { show: filter } : undefined} />
      </PendingResults>
    </>
  );
}
