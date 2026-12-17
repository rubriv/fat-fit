import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { IdParams } from "@/lib/page-props";
import { getBatch } from "@/features/production/queries";
import { VoidBatchDialog } from "@/features/production/production-forms";
import { formatMoney } from "@/lib/domain/money";
import { formatDate } from "@/lib/domain/dates";
import { formatQty } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Tanda" };

export default async function BatchPage({ params }: { params: IdParams }) {
  const { id } = await params;
  const { business } = await requireTenant();
  const { batch, remaining, snapshot } = await getBatch(business.id, id);
  const cur = business.currency;
  const unitLabel = batch.product?.unit_label ?? "pieza";
  const canVoid = batch.mode === "advance" && batch.status === "completed" && remaining === Number(batch.produced_qty);

  return (
    <>
      <Link href="/production" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Producción
      </Link>
      <PageHeader
        title={`Tanda #${batch.batch_number} · ${batch.product?.name ?? ""}`}
        description={`${formatDate(batch.produced_at)} · ${batch.mode === "advance" ? "Por adelantado" : "Para pedido"}${snapshot.version_no ? ` · receta v${snapshot.version_no}` : ""}`}
        actions={batch.status === "voided" ? <Badge variant="muted" className="text-sm">Anulada</Badge> : canVoid ? <VoidBatchDialog batchId={batch.id} /> : null}
      />
      {batch.status === "voided" ? <p className="mb-4 rounded-xl bg-muted p-3 text-sm">Anulada el {formatDate(batch.voided_at)}. Motivo: {batch.void_reason}</p> : null}
      {batch.order ? <p className="mb-4 text-sm">Producida para el <Link className="underline" href={`/orders/${batch.order.id}`}>pedido #{batch.order.order_number}</Link>.</p> : null}

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Planeadas" value={Number(batch.planned_qty).toLocaleString("es-MX")} />
        <Stat label="Salieron" value={Number(batch.produced_qty).toLocaleString("es-MX")} testId="produced" />
        <Stat label="Costo de ingredientes" value={formatMoney(Number(batch.ingredient_cost), cur)} />
        <Stat label={`Costo por ${unitLabel}`} value={formatMoney(Number(batch.unit_cost), cur)} testId="batch-unit-cost" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ingredientes consumidos</CardTitle>
          <CardDescription>Costo real según los lotes usados (primero los que caducan antes).</CardDescription>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr><th className="py-2 pr-3 font-medium">Ingrediente</th><th className="pr-3 text-right font-medium">Cantidad</th><th className="text-right font-medium">Costo</th></tr>
            </thead>
            <tbody>
              {(snapshot.items ?? []).map((i) => (
                <tr key={i.ingredient_id} className="border-t border-border">
                  <td className="py-2 pr-3">{i.name}</td>
                  <td className="pr-3 text-right">{formatQty(Number(i.consumed), i.unit)}</td>
                  <td className="text-right">{formatMoney(Number(i.cost), cur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {batch.notes ? <p className="mt-3 text-sm text-muted-foreground">{batch.notes}</p> : null}
        </CardContent>
      </Card>
    </>
  );
}

function Stat({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <div className="rounded-xl bg-card p-4 shadow-sm">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold" data-testid={testId}>{value}</p>
    </div>
  );
}
