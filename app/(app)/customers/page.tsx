import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { listCustomers } from "@/features/customers/queries";
import { PageHeader } from "@/components/layout/page-header";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { ActiveBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Clientes" };

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = parseListParams(await searchParams);
  const { business } = await requireTenant();
  const { rows, total } = await listCustomers(business.id, params);
  return (
    <>
      <PageHeader title="Clientes" description="Contacto y datos fiscales para facturar." />
      <ListToolbar params={params} placeholder="Buscar por nombre, teléfono o correo…" newHref="/customers/new" newLabel="Nuevo cliente" />
      <PendingResults>
      {rows.length === 0 ? (
        <EmptyState icon={Users} title={params.q ? "Sin resultados" : "Aún no hay clientes"} description={params.q ? "Prueba con otra búsqueda." : "Registra a tus clientes para asignarles pedidos y facturas."} />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((r) => {
            const rfc = r.fiscal.find((f) => f.is_default && f.is_active)?.rfc ?? r.fiscal.find((f) => f.is_active)?.rfc;
            return (
              <Link key={r.id} href={`/customers/${r.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-accent/50">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{[r.phone, r.email].filter(Boolean).join(" · ") || "Sin contacto"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {rfc ? <Badge variant="muted">{rfc}</Badge> : null}
                  <ActiveBadge active={r.is_active} />
                </div>
              </Link>
            );
          })}
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/customers" />
      </PendingResults>
    </>
  );
}
