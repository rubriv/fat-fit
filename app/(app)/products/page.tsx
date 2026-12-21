import type { Metadata } from "next";
import Link from "next/link";
import { Cookie } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { listProducts } from "@/features/products/queries";
import { formatMoney } from "@/lib/domain/money";
import { PageHeader } from "@/components/layout/page-header";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { ActiveDot } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Productos" };

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = parseListParams(await searchParams);
  const { business } = await requireTenant();
  const { rows, total } = await listProducts(business.id, params);
  return (
    <>
      <PageHeader title="Productos" description="Lo que horneas y cómo lo vendes." />
      <ListToolbar params={params} placeholder="Buscar producto…" newHref="/products/new" newLabel="Nuevo producto" />
      <PendingResults>
      {rows.length === 0 ? (
        <EmptyState icon={Cookie} title={params.q ? "Sin resultados" : "Aún no hay productos"} description={params.q ? "Prueba con otra búsqueda." : "Crea tu primera galleta y sus presentaciones (cajas de 6, 12, 24)."} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((r) => {
            const active = r.variants.filter((v) => v.is_active);
            const prices = active.map((v) => Number(v.price));
            return (
              <Link key={r.id} href={`/products/${r.id}`} className="group">
                <Card className="flex h-full flex-col overflow-hidden transition-colors group-hover:border-[#d9d2ca]">
                  <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#f3efea]">
                    {r.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- signed Storage URL
                      <img src={r.image_url} alt="" className="size-full object-cover" />
                    ) : <Cookie className="size-9 text-[#b8b0a8]" strokeWidth={1.6} />}
                  </div>
                  <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
                    <p className="line-clamp-2 text-[15px] font-bold leading-snug">{r.name}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {active.length} {active.length === 1 ? "presentación" : "presentaciones"}
                      {prices.length ? ` · desde ${formatMoney(Math.min(...prices), business.currency)}` : ""}
                    </p>
                    {r.category?.name ? <p className="text-xs text-muted-foreground">{r.category.name}</p> : null}
                    <div className="mt-auto pt-2"><ActiveDot active={r.is_active} /></div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <Pagination params={params} total={total} basePath="/products" />
      </PendingResults>
    </>
  );
}
