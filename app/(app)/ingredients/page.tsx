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
import { ActiveDot } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Ingredientes" };

export default async function IngredientsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = parseListParams(await searchParams);
  const { business } = await requireTenant();
  const { rows, total } = await listIngredients(business.id, params);

  return (
    <>
      <PageHeader title="Ingredientes y empaques" description="Insumos con su unidad, existencia y costo de referencia." />
      <ListToolbar params={params} placeholder="Buscar ingrediente…" newHref="/ingredients/new" newLabel="Nuevo ingrediente" />
      <PendingResults>
      {rows.length === 0 ? (
        <EmptyState icon={Wheat} title={params.q ? "Sin resultados" : "Aún no hay ingredientes"} description={params.q ? "Prueba con otra búsqueda." : "Da de alta harina, mantequilla, chocolate y también tus cajas y bolsas."} />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="whitespace-nowrap bg-subtle text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Nombre</th>
                <th scope="col" className="hidden px-3 py-3 font-semibold lg:table-cell">Categoría</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold sm:pr-5 md:pr-3">Existencia</th>
                <th scope="col" className="hidden px-3 py-3 text-right font-semibold md:table-cell md:pr-5 lg:pr-3">Mínimo</th>
                <th scope="col" className="hidden px-3 py-3 text-right font-semibold lg:table-cell lg:pr-5 xl:pr-3">Costo ref.</th>
                <th scope="col" className="hidden py-3 pl-3 pr-5 font-semibold xl:table-cell">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {rows.map((r) => {
                const min = Number(r.min_stock);
                const status = !r.is_active ? null
                  : min > 0 && r.stock.is_low_stock ? <Badge variant="warning">Stock bajo</Badge>
                  : r.stock.quantity <= 0 ? <Badge variant="muted">Sin existencia</Badge>
                  : null;
                return (
                  <tr key={r.id} className="relative hover:bg-subtle">
                    <th scope="row" className="min-w-[10rem] px-4 py-3 text-left font-normal sm:px-5">
                      <Link href={`/ingredients/${r.id}`} className="block font-semibold after:absolute after:inset-0">{r.name}</Link>
                      <span className="block text-xs text-muted-foreground">{INGREDIENT_KIND_LABEL[r.kind]}<span className="lg:hidden">{r.category?.name ? ` · ${r.category.name}` : ""}</span></span>
                    </th>
                    <td className="hidden px-3 py-3 text-muted-foreground lg:table-cell">{r.category?.name ?? "—"}</td>
                    <td className="px-3 py-3 text-right sm:pr-5 md:pr-3">
                      <span className="flex flex-col items-end gap-1 xl:flex-row xl:items-center xl:justify-end xl:gap-2">
                        <span className="whitespace-nowrap font-semibold xl:order-last">{formatQty(r.stock.quantity, r.base_unit)}</span>
                        {status}
                      </span>
                    </td>
                    <td className="hidden px-3 py-3 text-right text-muted-foreground md:table-cell md:pr-5 lg:pr-3">{min > 0 ? formatQty(min, r.base_unit) : "—"}</td>
                    <td className="hidden px-3 py-3 text-right text-muted-foreground lg:table-cell lg:pr-5 xl:pr-3">{r.reference_unit_cost != null ? formatUnitCost(Number(r.reference_unit_cost), r.base_unit, business.currency) : "—"}</td>
                    <td className="hidden py-3 pl-3 pr-5 xl:table-cell"><ActiveDot active={r.is_active} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/ingredients" />
      </PendingResults>
    </>
  );
}
