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
import { ActiveBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Productos" };

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = parseListParams(await searchParams);
  const { business } = await requireTenant();
  const { rows, total } = await listProducts(business.id, params);
  return (
    <>
      <PageHeader title="Productos" description="Lo que horneas y cómo lo vendes." />
      <ListToolbar params={params} placeholder="Buscar producto…" newHref="/products/new" newLabel="Nuevo producto" />
      {rows.length === 0 ? (
        <EmptyState icon={Cookie} title={params.q ? "Sin resultados" : "Aún no hay productos"} description={params.q ? "Prueba con otra búsqueda." : "Crea tu primera galleta y sus presentaciones (cajas de 6, 12, 24)."} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => {
            const active = r.variants.filter((v) => v.is_active);
            const prices = active.map((v) => Number(v.price));
            return (
              <Link key={r.id} href={`/products/${r.id}`}>
                <Card className="flex h-full gap-3 p-3 transition-colors hover:bg-accent/40">
                  <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary">
                    {r.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- signed Storage URL
                      <img src={r.image_url} alt="" className="size-full object-cover" />
                    ) : <Cookie className="size-8 text-muted-foreground" />}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {active.length} {active.length === 1 ? "presentación" : "presentaciones"}
                      {prices.length ? ` · desde ${formatMoney(Math.min(...prices), business.currency)}` : ""}
                    </p>
                    {r.category?.name ? <p className="text-xs text-muted-foreground">{r.category.name}</p> : null}
                    <ActiveBadge active={r.is_active} />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <Pagination params={params} total={total} basePath="/products" />
    </>
  );
}
