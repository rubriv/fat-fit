import type { Metadata } from "next";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { parseListParams } from "@/lib/list-params";
import { listPayments, listReceivables } from "@/features/payments/queries";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, PAYMENT_STATUS_VARIANT } from "@/features/payments/schemas";
import { formatMoney } from "@/lib/domain/money";
import { formatDateTime } from "@/lib/domain/dates";
import { PageHeader } from "@/components/layout/page-header";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AutoSubmitForm } from "@/components/shared/auto-submit-form";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Pagos" };

export default async function PaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = parseListParams(sp);
  const m = Array.isArray(sp.method) ? sp.method[0] : sp.method;
  const method = m === "cash" || m === "transfer" ? m : "all";
  const { business } = await requireTenant();
  const [{ rows, total }, receivables] = await Promise.all([listPayments(business.id, params, method), listReceivables(business.id)]);
  const cur = business.currency;
  const owed = receivables.reduce((s, r) => s + r.balance, 0);

  return (
    <>
      <PageHeader title="Pagos" description="Cobros registrados en los pedidos. Un pago nunca se borra: se anula con motivo." />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <div>
          <AutoSubmitForm className="mb-4 flex gap-2" role="search">
            <div className="w-48">
              <NativeSelect name="method" defaultValue={method} aria-label="Forma de pago">
                <option value="all">Todas las formas</option>
                <option value="cash">Efectivo</option>
                <option value="transfer">Transferencia</option>
              </NativeSelect>
            </div>
          </AutoSubmitForm>
          <PendingResults>
          {rows.length === 0 ? (
            <EmptyState icon={Wallet} title="Aún no hay pagos" description="Los pagos se registran desde cada pedido." />
          ) : (
            <Card className="divide-y divide-border overflow-hidden">
              {rows.map((p) => (
                <Link key={p.id} href={`/orders/${p.order?.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-accent/50">
                  <div className="min-w-0">
                    <p className="truncate font-medium">Pedido #{p.order?.order_number} · {p.order?.customer?.name ?? "Sin cliente"}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(p.paid_at, business.timezone)} · {PAYMENT_METHOD_LABEL[p.method]}{p.reference ? ` · ${p.reference}` : ""}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${p.voided_at ? "text-muted-foreground line-through" : ""}`}>{formatMoney(Number(p.amount), cur)}</p>
                    {p.voided_at ? <Badge variant="muted">Anulado</Badge> : null}
                  </div>
                </Link>
              ))}
            </Card>
          )}
          <Pagination params={params} total={total} basePath="/payments" extra={method !== "all" ? { method } : undefined} />
          </PendingResults>
        </div>
        <Card className="h-fit">
          <CardHeader><CardTitle>Por cobrar · {formatMoney(owed, cur)}</CardTitle></CardHeader>
          <CardContent>
            {receivables.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nadie te debe.</p>
            ) : (
              <ul className="divide-y divide-border text-sm" aria-label="Por cobrar">
                {receivables.map((r) => (
                  <li key={r.order_id} className="flex items-center justify-between gap-2 py-2">
                    <Link className="hover:underline" href={`/orders/${r.order_id}`}>#{r.order_number} · {r.customer}</Link>
                    <span className="flex items-center gap-2">
                      <Badge variant={PAYMENT_STATUS_VARIANT[r.payment_status ?? "unpaid"]}>{PAYMENT_STATUS_LABEL[r.payment_status ?? "unpaid"]}</Badge>
                      <span className="font-semibold">{formatMoney(r.balance, cur)}</span>
                    </span>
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
