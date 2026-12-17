import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CalendarClock, CheckCircle2, Circle } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import { NAV_ITEMS, isAvailable } from "@/lib/navigation";
import { setupProgress, upcomingOrders } from "@/features/dashboard/queries";
import { inventoryAlerts } from "@/features/inventory/queries";
import { deliveredSales, expensesIn, paymentsIn } from "@/features/reports/queries";
import { listReceivables } from "@/features/payments/queries";
import { ORDER_STATUS_LABEL, ORDER_STATUS_VARIANT } from "@/features/orders/schemas";
import { formatMoney } from "@/lib/domain/money";
import { formatDateTime, todayIn, zonedInputToIso } from "@/lib/domain/dates";
import { nextDay } from "@/lib/domain/reports";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Inicio" };

function greeting(timezone: string) {
  const hour = Number(new Intl.DateTimeFormat("es-MX", { hour: "numeric", hour12: false, timeZone: timezone }).format(new Date()));
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

function routeAvailable(href: string) {
  const item = NAV_ITEMS.find((n) => href === n.href || href.startsWith(`${n.href}/`));
  return item ? isAvailable(item) : true;
}

export default async function DashboardPage() {
  const { business } = await requireTenant();
  const tz = business.timezone;
  const today = todayIn(tz);
  const month = { from: `${today.slice(0, 7)}-01`, to: today };
  const day = { from: today, to: today };
  let weekEnd = today;
  for (let i = 0; i < 7; i++) weekEnd = nextDay(weekEnd);
  const [steps, alerts, salesMonth, salesToday, paidMonth, paidToday, expMonth, receivables, upcoming] = await Promise.all([
    setupProgress(business.id),
    inventoryAlerts(business.id),
    deliveredSales(business.id, month, tz),
    deliveredSales(business.id, day, tz),
    paymentsIn(business.id, month, tz),
    paymentsIn(business.id, day, tz),
    expensesIn(business.id, month),
    listReceivables(business.id),
    upcomingOrders(business.id, zonedInputToIso(`${weekEnd}T00:00`, tz)),
  ]);
  const cur = business.currency;
  const owed = receivables.reduce((s, r) => s + r.balance, 0);
  const expired = alerts.expiring.filter((l) => l.days_left < 0).length;
  const setupDone = steps.every((s) => s.done);
  const now = new Date().toISOString();

  return (
    <>
      <PageHeader title={greeting(tz)} description={business.name} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ventas de hoy" value={formatMoney(salesToday.sales, cur)} hint={`Cobrado hoy ${formatMoney(paidToday.total, cur)}`} testId="d-sales-today" />
        <Stat label="Ventas del mes" value={formatMoney(salesMonth.sales, cur)} hint={`Utilidad bruta ${formatMoney(salesMonth.sales - salesMonth.cost, cur)}`} testId="d-sales-month" />
        <Stat label="Cobrado del mes" value={formatMoney(paidMonth.total, cur)} hint={`Gastos ${formatMoney(expMonth.total, cur)}`} />
        <Stat label="Por cobrar" value={formatMoney(owed, cur)} hint={`${receivables.length} pedido${receivables.length === 1 ? "" : "s"}`} href="/payments" testId="d-owed" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Por entregar (próximos 7 días)</CardTitle></CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay entregas programadas. <Link className="underline" href="/orders/new">Captura un pedido</Link>.</p>
              ) : (
                <ul className="divide-y divide-border text-sm" aria-label="Por entregar">
                  {upcoming.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-2 py-2">
                      <Link className="hover:underline" href={`/orders/${o.id}`}>#{o.order_number} · {o.customer?.name ?? "Sin cliente"}</Link>
                      <span className="flex items-center gap-2">
                        <span className={o.delivery_at && o.delivery_at < now ? "font-medium text-destructive" : "text-muted-foreground"}>{formatDateTime(o.delivery_at, tz)}</span>
                        <Badge variant={ORDER_STATUS_VARIANT[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          {alerts.low.length || alerts.expiring.length ? (
            <Card>
              <CardHeader><CardTitle>Inventario</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {alerts.low.length ? (
                  <Link href="/inventory?show=low" className="flex items-center gap-2 hover:underline"><AlertTriangle className="size-4 text-amber-600" /> {alerts.low.length} insumo{alerts.low.length === 1 ? "" : "s"} con stock bajo</Link>
                ) : null}
                {alerts.expiring.length ? (
                  <Link href="/inventory?show=expiring" className="flex items-center gap-2 hover:underline"><CalendarClock className="size-4 text-red-600" /> {alerts.expiring.length} lote{alerts.expiring.length === 1 ? "" : "s"} por caducar{expired ? ` (${expired} ya caducado${expired === 1 ? "" : "s"})` : ""}</Link>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
        {setupDone ? null : (
          <Card className="h-fit">
            <CardHeader><CardTitle>Primeros pasos</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {steps.map((s) => (
                  <li key={s.label} className="flex items-start gap-2 text-sm">
                    {s.done ? <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" /> : <Circle className="mt-0.5 size-4 text-muted-foreground" />}
                    {routeAvailable(s.href) ? (
                      <Link href={s.href} className={s.done ? "text-muted-foreground line-through" : "hover:underline"}>{s.label}</Link>
                    ) : (
                      <span className={s.done ? "text-muted-foreground line-through" : ""}>{s.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

function Stat({ label, value, hint, href, testId }: { label: string; value: string; hint?: string; href?: string; testId?: string }) {
  const body = (
    <>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold" data-testid={testId}>{value}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </>
  );
  return href ? <Link href={href} className="rounded-xl bg-card p-4 shadow-sm hover:bg-accent/50">{body}</Link> : <div className="rounded-xl bg-card p-4 shadow-sm">{body}</div>;
}
