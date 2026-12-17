import type { Metadata } from "next";
import { requireTenant } from "@/lib/tenant";
import type { IdParams } from "@/lib/page-props";
import { getCustomer } from "@/features/customers/queries";
import { setFiscalProfileActive } from "@/features/customers/actions";
import { CustomerForm } from "@/features/customers/customer-form";
import { FiscalProfileDialog } from "@/features/customers/fiscal-profile-dialog";
import { cfdiUseLabel, taxRegimeLabel } from "@/lib/domain/sat";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { ActiveBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Cliente" };

export default async function CustomerPage({ params }: { params: IdParams }) {
  const { id } = await params;
  const { business } = await requireTenant();
  const { customer, profiles } = await getCustomer(business.id, id);
  return (
    <>
      <PageHeader title={customer.name} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="h-fit"><CardContent className="pt-5"><CustomerForm customer={customer} /></CardContent></Card>
        <Card className="h-fit">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Datos fiscales</CardTitle>
              <CardDescription>Para facturar (CFDI 4.0).</CardDescription>
            </div>
            <FiscalProfileDialog customerId={customer.id} isFirst={profiles.length === 0} />
          </CardHeader>
          <CardContent>
            {profiles.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos fiscales. Agrégalos solo si el cliente pide factura.</p>
            ) : (
              <ul className="space-y-3">
                {profiles.map((f) => (
                  <li key={f.id} className="rounded-xl border border-border p-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="font-medium">{f.rfc} {f.is_default ? <Badge>Por defecto</Badge> : null}</p>
                        <p>{f.legal_name}</p>
                        <p className="text-xs text-muted-foreground">CP {f.fiscal_postal_code} · {f.tax_regime} {taxRegimeLabel(f.tax_regime)}</p>
                        <p className="text-xs text-muted-foreground">Uso: {f.cfdi_use} {cfdiUseLabel(f.cfdi_use)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <ActiveBadge active={f.is_active} />
                        <FiscalProfileDialog customerId={customer.id} profile={f} />
                      </div>
                    </div>
                    <div className="mt-2">
                      <ConfirmAction
                        action={setFiscalProfileActive.bind(null, customer.id, f.id, !f.is_active)}
                        title={f.is_active ? "¿Desactivar datos fiscales?" : "¿Activar datos fiscales?"}
                        description="Las facturas ya registradas no cambian."
                        confirmLabel={f.is_active ? "Desactivar" : "Activar"}
                        triggerLabel={f.is_active ? "Desactivar" : "Activar"}
                        variant="ghost"
                        size="sm"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
