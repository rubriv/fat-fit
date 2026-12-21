import type { Metadata } from "next";
import Link from "next/link";
import { Truck } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { listSuppliers } from "@/features/suppliers/queries";
import { PageHeader } from "@/components/layout/page-header";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { ActiveBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Proveedores" };

export default async function SuppliersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = parseListParams(await searchParams);
  const { business } = await requireTenant();
  const { rows, total } = await listSuppliers(business.id, params);
  return (
    <>
      <PageHeader title="Proveedores" description="A quién le compras y a qué precio." />
      <ListToolbar params={params} placeholder="Buscar proveedor…" newHref="/suppliers/new" newLabel="Nuevo proveedor" />
      <PendingResults>
      {rows.length === 0 ? (
        <EmptyState icon={Truck} title={params.q ? "Sin resultados" : "Aún no hay proveedores"} description={params.q ? "Prueba con otra búsqueda." : "Registra tus proveedores para comparar precios por ingrediente."} />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((r) => (
            <Link key={r.id} href={`/suppliers/${r.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-accent/50">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.name}</p>
                <p className="truncate text-xs text-muted-foreground">{[r.contact_person, r.phone, r.email].filter(Boolean).join(" · ") || "Sin datos de contacto"}</p>
              </div>
              <ActiveBadge active={r.is_active} />
            </Link>
          ))}
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/suppliers" />
      </PendingResults>
    </>
  );
}
