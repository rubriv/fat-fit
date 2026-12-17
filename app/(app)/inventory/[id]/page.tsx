import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { IdParams, SearchParams } from "@/lib/page-props";
import { getIngredientInventory, MOVEMENTS_PAGE } from "@/features/inventory/queries";
import { AdjustmentForm } from "@/features/inventory/adjustment-form";
import { EXPIRY_WARNING_DAYS, MOVEMENT_LABEL } from "@/features/inventory/schemas";
import { formatMoney, formatUnitCost } from "@/lib/domain/money";
import { daysUntil, formatDate, todayIn } from "@/lib/domain/dates";
import { UNIT_LABELS, formatQty } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Inventario" };

const SOURCE_HREF: Record<string, string> = { purchase: "/purchases/" };

export default async function IngredientInventoryPage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const pageNum = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1;
  const { business } = await requireTenant();
  const { ingredient, lots, movements, totalMovements, stockValue, currentCost } = await getIngredientInventory(business.id, id, page);
  const unit = ingredient.base_unit;
  const cur = business.currency;
  const today = todayIn(business.timezone);
  const pages = Math.max(1, Math.ceil(totalMovements / MOVEMENTS_PAGE));

  return (
    <>
      <Link href="/inventory" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Inventario
      </Link>
      <PageHeader
        title={ingredient.name ?? ""}
        description={ingredient.min_stock > 0 ? `Mínimo ${formatQty(ingredient.min_stock, unit)}` : "Sin stock mínimo definido"}
        actions={<Button asChild variant="outline"><Link href={`/ingredients/${ingredient.id}`}>Editar ingrediente</Link></Button>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="rounded-xl bg-card p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Existencia</p>
          <p className="text-2xl font-semibold" data-testid="stock-total">{formatQty(ingredient.quantity, unit)}</p>
          {ingredient.is_low_stock && ingredient.min_stock > 0 ? <Badge variant="warning">Stock bajo</Badge> : null}
        </div>
        <div className="rounded-xl bg-card p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Valor (costo de lotes)</p>
          <p className="text-2xl font-semibold">{formatMoney(stockValue, cur)}</p>
        </div>
        <div className="col-span-2 rounded-xl bg-card p-4 shadow-sm md:col-span-1">
          <p className="text-xs text-muted-foreground">Costo actual para recetas</p>
          <p className="text-2xl font-semibold">{currentCost === null ? "—" : formatUnitCost(currentCost, UNIT_LABELS[unit], cur)}</p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Lotes con existencia</CardTitle>
              <CardDescription>Se consumen primero los que caducan antes. Los caducados no se usan en producción.</CardDescription>
            </CardHeader>
            <CardContent>
              {lots.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay existencias.</p>
              ) : (
                <ul className="divide-y divide-border" aria-label="Lotes">
                  {lots.map((l) => {
                    const days = l.expires_on ? daysUntil(l.expires_on, today) : null;
                    return (
                      <li key={l.lot_id} className="flex items-center justify-between gap-2 py-2 text-sm">
                        <div>
                          <p className="font-medium">{l.lot_code ?? "Sin código de lote"}</p>
                          <p className="text-xs text-muted-foreground">Entró {formatDate(l.received_at)} · {formatUnitCost(l.unit_cost, UNIT_LABELS[unit], cur)}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{formatQty(l.quantity, unit)}</p>
                          {days === null ? null : days < 0 ? <Badge variant="danger">Caducado</Badge> : days <= EXPIRY_WARNING_DAYS ? <Badge variant="warning">Caduca {formatDate(l.expires_on)}</Badge> : <p className="text-xs text-muted-foreground">Caduca {formatDate(l.expires_on)}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Movimientos</CardTitle>
              <CardDescription>Historial completo; nada se borra. Las correcciones son movimientos nuevos.</CardDescription>
            </CardHeader>
            <CardContent>
              {movements.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin movimientos todavía.</p>
              ) : (
                <ul className="divide-y divide-border" aria-label="Movimientos">
                  {movements.map((m) => {
                    const q = Number(m.quantity);
                    const href = m.source_id && SOURCE_HREF[m.source_type] ? `${SOURCE_HREF[m.source_type]}${m.source_id}` : null;
                    return (
                      <li key={m.id} className="flex items-start justify-between gap-2 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium">{href ? <Link href={href} className="hover:underline">{MOVEMENT_LABEL[m.movement_type]}</Link> : MOVEMENT_LABEL[m.movement_type]}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(m.occurred_at)}{m.reason ? ` · ${m.reason}` : ""}</p>
                        </div>
                        <p className={`whitespace-nowrap font-semibold ${q > 0 ? "text-emerald-700" : "text-destructive"}`}>{q > 0 ? "+" : "−"}{formatQty(Math.abs(q), unit)}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
              {pages > 1 ? (
                <div className="mt-3 flex items-center justify-between text-sm">
                  {page > 1 ? <Link className="underline" href={`/inventory/${id}?page=${page - 1}`}>Más recientes</Link> : <span />}
                  <span className="text-muted-foreground">Página {page} de {pages}</span>
                  {page < pages ? <Link className="underline" href={`/inventory/${id}?page=${page + 1}`}>Anteriores</Link> : <span />}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Ajuste o merma</CardTitle>
            <CardDescription>Para compras usa <Link href="/purchases/new" className="underline">Compras</Link>; aquí van conteos, mermas y devoluciones.</CardDescription>
          </CardHeader>
          <CardContent>
            <AdjustmentForm ingredientId={ingredient.id} baseUnit={unit} lots={lots} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
