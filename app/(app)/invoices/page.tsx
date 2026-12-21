import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { listInvoices } from "@/features/invoices/queries";
import { INVOICE_STATUS_LABEL, INVOICE_STATUS_VARIANT, parseInvoiceStatus } from "@/features/invoices/schemas";
import { formatMoney } from "@/lib/domain/money";
import { formatDate } from "@/lib/domain/dates";
import { PageHeader } from "@/components/layout/page-header";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AutoSubmitForm } from "@/components/shared/auto-submit-form";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Facturas" };

export default async function InvoicesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = parseListParams(sp);
  const state = parseInvoiceStatus(sp.state);
  const { business } = await requireTenant();
  const { rows, total } = await listInvoices(business.id, params, state);
  return (
    <>
      <PageHeader title="Facturas" description="Seguimiento de los pedidos que piden factura. La factura se timbra fuera de FatFit; aquí guardas folio fiscal, PDF y XML." />
      <AutoSubmitForm className="mb-4 flex gap-2" role="search">
        <div className="w-full sm:w-48">
          <NativeSelect name="state" defaultValue={state} aria-label="Estado de la factura">
            <option value="pending">Por facturar</option>
            <option value="invoiced">Facturadas</option>
            <option value="cancelled">Canceladas</option>
            <option value="all">Todas</option>
          </NativeSelect>
        </div>
      </AutoSubmitForm>
      <PendingResults>
      {rows.length === 0 ? (
        <EmptyState icon={FileText} title={state === "pending" ? "Nada por facturar" : "Sin resultados"} description="Marca en el pedido cuando el cliente pida factura." />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((r) => (
            <Link key={r.order_id} href={`/orders/${r.order_id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-accent/50">
              <div className="min-w-0">
                <p className="truncate font-medium">Pedido #{r.order?.order_number} · {r.order?.customer?.name ?? "Sin cliente"}</p>
                <p className="text-xs text-muted-foreground">
                  {r.profile?.rfc ?? "Sin datos fiscales"}
                  {r.invoice_date ? ` · ${formatDate(r.invoice_date)}` : ""}
                  {r.folio ? ` · ${r.series ?? ""}${r.folio}` : ""}
                  {r.pdf_path ? " · PDF" : ""}{r.xml_path ? " · XML" : ""}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{formatMoney(r.total, business.currency)}</p>
                <Badge variant={INVOICE_STATUS_VARIANT[r.status]}>{INVOICE_STATUS_LABEL[r.status]}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      )}
      <Pagination params={params} total={total} basePath="/invoices" extra={state !== "pending" ? { state } : undefined} />
      </PendingResults>
    </>
  );
}
