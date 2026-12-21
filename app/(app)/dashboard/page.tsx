import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, Circle, Plus } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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

  const dateLabel = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(new Date());
  const doneCount = steps.filter((s) => s.done).length;
  const nowMs = new Date().getTime();

  return (
    <>
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[13px] font-semibold text-muted-foreground">{dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}</p>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em] md:text-[28px]">{greeting(tz)} · {business.name}</h1>
        </div>
        <Button asChild className="hidden md:inline-flex">
          <Link href="/orders/new"><Plus /> Nuevo pedido</Link>
        </Button>
      </header>

      <section aria-label="Resumen" className="mb-4 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Stat label="Ventas de hoy" value={formatMoney(salesToday.sales, cur)} hint={`${salesToday.orders.length} pedido${salesToday.orders.length === 1 ? "" : "s"} entregado${salesToday.orders.length === 1 ? "" : "s"}`} testId="d-sales-today" />
        <Stat label="Cobrado hoy" value={formatMoney(paidToday.total, cur)} hint={`Este mes ${formatMoney(paidMonth.total, cur)}`} />
        <Stat label="Por cobrar" value={formatMoney(owed, cur)} hint={`${receivables.length} pedido${receivables.length === 1 ? "" : "s"} con saldo`} href="/payments" testId="d-owed" />
        <Stat label="Ventas del mes" value={formatMoney(salesMonth.sales, cur)} hint={`Utilidad ${formatMoney(salesMonth.sales - salesMonth.cost, cur)} · Gastos ${formatMoney(expMonth.total, cur)}`} testId="d-sales-month" />
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <Card className="overflow-hidden" aria-labelledby="upcoming-title">
          <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2">
              <h2 id="upcoming-title" className="text-[17px] font-bold">Próximas entregas</h2>
              {upcoming.length ? <span className="rounded-full bg-muted px-2 text-xs font-bold leading-5 text-ink-soft">{upcoming.length}</span> : null}
            </div>
            <Link href="/orders" className="text-sm font-semibold underline-offset-4 hover:underline">Ver todos</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="border-t border-border px-4 py-5 text-sm text-muted-foreground sm:px-5">No hay entregas en los próximos 7 días. <Link className="font-semibold text-foreground underline underline-offset-4" href="/orders/new">Captura un pedido</Link>.</p>
          ) : (
            <ul className="divide-y divide-border border-t border-border" aria-label="Por entregar">
              {upcoming.map((o, idx) => {
                const name = o.customer?.name ?? "Sin cliente";
                const lateDays = o.delivery_at ? Math.floor((nowMs - Date.parse(o.delivery_at)) / 86_400_000) : -1;
                const late = o.delivery_at != null && Date.parse(o.delivery_at) < nowMs;
                return (
                  <li key={o.id}>
                    <Link href={`/orders/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-subtle sm:px-5">
                      <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] text-sm font-bold ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}>{initials(name)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold">{name} <span className="font-medium text-muted-foreground">#{o.order_number}</span></span>
                        <span className="block text-[13px] text-muted-foreground">
                          {formatDateTime(o.delivery_at, tz)}
                          {late ? <span className="font-semibold text-destructive"> · {lateDays >= 1 ? `Atrasado ${lateDays} día${lateDays === 1 ? "" : "s"}` : "Atrasado"}</span> : null}
                        </span>
                      </span>
                      <Badge variant={ORDER_STATUS_VARIANT[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          {setupDone ? null : (
            <Card>
              <CardContent className="space-y-3.5">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-[17px] font-bold">Primeros pasos</h2>
                  <span className="text-[13px] font-semibold text-muted-foreground">{doneCount} de {steps.length}</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={doneCount} aria-label="Avance">
                  <div className="h-1.5 rounded-full bg-[#2f8a55]" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
                </div>
                <ul className="space-y-0.5">
                  {steps.map((s) => (
                    <li key={s.label}>
                      {routeAvailable(s.href) && !s.done ? (
                        <Link href={s.href} className="flex items-center gap-2.5 rounded-lg py-1.5 text-sm font-semibold hover:text-primary-ink">
                          <Circle className="size-[18px] shrink-0 text-[#b8b0a8]" />
                          <span className="flex-1">{s.label}</span>
                          <ChevronRight className="size-4 text-muted-foreground" />
                        </Link>
                      ) : (
                        <span className={`flex items-center gap-2.5 py-1.5 text-sm ${s.done ? "text-muted-foreground" : ""}`}>
                          {s.done ? <CheckCircle2 className="size-[18px] shrink-0 text-success" /> : <Circle className="size-[18px] shrink-0 text-[#b8b0a8]" />}
                          {s.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          {alerts.low.length || alerts.expiring.length ? (
            <Card>
              <CardContent className="space-y-2">
                <h2 className="mb-1 text-[17px] font-bold">Inventario</h2>
                {alerts.low.length ? (
                  <Link href="/inventory?show=low" className="flex items-center gap-2 rounded-[10px] bg-warning-soft px-3 py-2.5 text-sm font-semibold text-warning"><AlertTriangle className="size-4 shrink-0" /> {alerts.low.length} insumo{alerts.low.length === 1 ? "" : "s"} con stock bajo</Link>
                ) : null}
                {alerts.expiring.length ? (
                  <Link href="/inventory?show=expiring" className="flex items-center gap-2 rounded-[10px] bg-destructive-soft px-3 py-2.5 text-sm font-semibold text-destructive"><CalendarClock className="size-4 shrink-0" /> {alerts.expiring.length} lote{alerts.expiring.length === 1 ? "" : "s"} por caducar{expired ? ` (${expired} ya caducado${expired === 1 ? "" : "s"})` : ""}</Link>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
      <Link
        href="/orders/new"
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-[52px] items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-bold text-white shadow-[0_6px_16px_rgba(26,23,20,0.25)] md:hidden"
      >
        <Plus className="size-[18px]" strokeWidth={2.6} /> Nuevo pedido
      </Link>
    </>
  );
}

const AVATAR_TONES = ["bg-primary-soft text-primary-ink", "bg-info-soft text-info", "bg-success-soft text-success", "bg-warning-soft text-warning"];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "#";
}

function Stat({ label, value, hint, href, testId }: { label: string; value: string; hint?: string; href?: string; testId?: string }) {
  const body = (
    <>
      <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
      <p className="text-[22px] font-extrabold leading-tight tracking-[-0.02em] md:text-[26px]" data-testid={testId}>{value}</p>
      {hint ? <p className="text-xs text-muted-foreground md:text-[13px]">{hint}</p> : null}
    </>
  );
  const cls = "flex flex-col gap-1.5 rounded-[14px] border border-border bg-card p-4 md:p-5";
  return href ? <Link href={href} className={`${cls} transition-colors hover:border-[#d9d2ca] hover:bg-subtle`}>{body}</Link> : <div className={cls}>{body}</div>;
}
