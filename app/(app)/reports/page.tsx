import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { getReport } from "@/features/reports/queries";
import { parsePeriod, presets } from "@/features/reports/period";
import { formatMoney } from "@/lib/domain/money";
import { formatDate, todayIn } from "@/lib/domain/dates";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Reportes" };

const pct = (n: number | null) => (n === null ? "—" : `${Math.round(n * 100)}%`);

export default async function ReportsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { business } = await requireTenant();
  const today = todayIn(business.timezone);
  const period = parsePeriod(sp, today);
  const r = await getReport(business.id, period, business.timezone);
  const cur = business.currency;
  const q = `from=${period.from}&to=${period.to}`;

  return (
    <>
      <PageHeader title="Reportes" description={`Del ${formatDate(period.from)} al ${formatDate(period.to)}. Las ventas cuentan cuando el pedido se entrega.`} />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        {presets(today).map((p) => (
          <Button key={p.label} asChild size="sm" variant={p.from === period.from && p.to === period.to ? "default" : "outline"}>
            <Link href={`/reports?from=${p.from}&to=${p.to}`}>{p.label}</Link>
          </Button>
        ))}
        <form className="flex items-end gap-2" aria-label="Periodo">
          <div className="space-y-1"><Label htmlFor="from" className="text-xs">Desde</Label><Input id="from" type="date" name="from" defaultValue={period.from} className="h-9" /></div>
          <div className="space-y-1"><Label htmlFor="to" className="text-xs">Hasta</Label><Input id="to" type="date" name="to" defaultValue={period.to} className="h-9" /></div>
          <Button type="submit" size="sm" variant="outline">Ver</Button>
        </form>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ventas entregadas" value={formatMoney(r.pnl.sales, cur)} hint={`${r.sales.orders.length} pedidos`} testId="r-sales" />
        <Stat label="Utilidad bruta" value={formatMoney(r.pnl.gross, cur)} hint={`Margen ${pct(r.pnl.grossMargin)}`} testId="r-gross" />
        <Stat label="Gastos" value={formatMoney(r.pnl.expenses, cur)} testId="r-expenses" />
        <Stat label="Utilidad neta" value={formatMoney(r.pnl.net, cur)} testId="r-net" />
        <Stat label="Cobrado" value={formatMoney(r.payments.total, cur)} hint={`Efectivo ${formatMoney(r.payments.cash, cur)} · Transf. ${formatMoney(r.payments.transfer, cur)}`} testId="r-paid" />
        <Stat label="Compras recibidas" value={formatMoney(r.purchases.total, cur)} hint={`${r.purchases.count} compras`} />
        <Stat label="Merma de ingredientes" value={formatMoney(r.waste.ingredients, cur)} />
        <Stat label="Piezas perdidas al hornear" value={r.waste.productUnits.toLocaleString("es-MX")} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Ventas por producto</CardTitle>
              <CardDescription>Costo real guardado al producir.</CardDescription>
            </div>
            <Button asChild size="sm" variant="outline"><a href={`/reports/export?kind=sales&${q}`} download><Download /> CSV</a></Button>
          </CardHeader>
          <CardContent>
            {r.sales.byProduct.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin pedidos entregados en el periodo.</p>
            ) : (
              <table className="w-full text-sm" aria-label="Ventas por producto">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr><th className="py-2 pr-3 font-medium">Producto</th><th className="pr-3 text-right font-medium">Piezas</th><th className="pr-3 text-right font-medium">Venta</th><th className="pr-3 text-right font-medium">Costo</th><th className="text-right font-medium">Margen</th></tr>
                </thead>
                <tbody>
                  {r.sales.byProduct.map((p) => (
                    <tr key={p.productName} className="border-t border-border">
                      <td className="py-2 pr-3">{p.productName}</td>
                      <td className="pr-3 text-right">{p.units.toLocaleString("es-MX")}</td>
                      <td className="pr-3 text-right">{formatMoney(p.revenue, cur)}</td>
                      <td className="pr-3 text-right">{formatMoney(p.cost, cur)}</td>
                      <td className="text-right">{pct(p.margin)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Gastos por categoría</CardTitle>
            <Button asChild size="sm" variant="outline"><a href={`/reports/export?kind=expenses&${q}`} download><Download /> CSV</a></Button>
          </CardHeader>
          <CardContent>
            {r.expenses.byCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin gastos en el periodo.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {r.expenses.byCategory.map(([name, amount]) => (
                  <li key={name} className="flex justify-between"><span>{name}</span><span>{formatMoney(amount, cur)}</span></li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Cobros</CardTitle>
            <Button asChild size="sm" variant="outline"><a href={`/reports/export?kind=payments&${q}`} download><Download /> CSV</a></Button>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {r.payments.rows.length} pagos por {formatMoney(r.payments.total, cur)} en el periodo.
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, hint, testId }: { label: string; value: string; hint?: string; testId?: string }) {
  return (
    <div className="rounded-xl bg-card p-4 shadow-sm">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold" data-testid={testId}>{value}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
