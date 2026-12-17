import type { Metadata } from "next";
import Link from "next/link";
import { Wheat } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { listIngredients } from "@/features/ingredients/queries";
import { INGREDIENT_KIND_LABEL } from "@/features/ingredients/schemas";
import { formatQty } from "@/lib/domain/units";
import { formatUnitCost } from "@/lib/domain/money";
import { PageHeader } from "@/components/layout/page-header";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { ActiveBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Ingredientes" };

export default async function IngredientsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = parseListParams(await searchParams);
  const { business } = await requireTenant();
  const { rows, total } = await listIngredients(business.id, params);

  return (
    <>
      <PageHeader title="Ingredientes y empaques" description="Insumos con su unidad, stock y costo de referencia." />
      <ListToolbar params={params} placeholder="Buscar ingrediente…" newHref="/ingredients/new" newLabel="Nuevo ingrediente" />
      {rows.length === 0 ? (
        <EmptyState icon={Wheat} title={params.q ? "Sin resultados" : "Aún no hay ingredientes"} description={params.q ? "Prueba con otra búsqueda." : "Da de alta harina, mantequilla, chocolate y también tus cajas y bolsas."} />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((r) => (
            <Link key={r.id} href={`/ingredients/${r.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-accent/50 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.name}</p>
                <p className="text-xs text-muted-foreground">{INGREDIENT_KIND_LABEL[r.kind]}{r.category?.name ? ` · ${r.category.name}` : ""}</p>
              </div>
              <div className="text-right md:text-left">
                <p className="text-sm">{formatQty(r.stock.quantity, r.base_unit)}</p>
                {r.stock.is_low_stock && r.is_active ? <Badge variant="warning">Stock bajo</Badge> : null}
              </div>
              <p className="hidden text-sm text-muted-foreground md:block">Mín. {formatQty(Number(r.min_stock), r.base_unit)}</p>
              <p className="hidden text-sm text-muted-foreground md:block">{r.reference_unit_cost != null ? formatUnitCost(Number(r.reference_unit_cost), r.base_unit, business.currency) : "Sin costo"}</p>
              <div className="hidden md:block"><ActiveBadge active={r.is_active} /></div>
            </Link>
          ))}
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/ingredients" />
    </>
  );
}
