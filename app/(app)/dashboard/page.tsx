import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CalendarClock, CheckCircle2, Circle, Plus } from "lucide-react";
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

  const dateLabel = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "short", timeZone: tz }).format(new Date()).replace(".", "");

  return (
    <>
      <div className="mb-5 space-y-0.5">
        <p className="text-sm font-medium text-muted-foreground">{greeting(tz)} · {business.name}</p>
        <h1 className="font-display text-[1.9rem] font-extrabold leading-tight md:text-4xl">{dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}</h1>
      </div>
      <div className="mb-4 grid gap-3 lg:grid-cols-[1.3fr_2fr]">
        <section aria-label="Hoy" className="flex flex-col gap-4 rounded-3xl bg-ink p-5 text-white">
          <p className="text-sm text-white/70">Ventas de hoy</p>
          <p className="-mt-3 text-[2.6rem] font-extrabold leading-none tracking-tight" data-testid="d-sales-today">{formatMoney(salesToday.sales, cur)}</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-ink-soft px-3 py-2.5">
              <p className="text-xs text-white/70">Cobrado hoy</p>
              <p className="font-bold">{formatMoney(paidToday.total, cur)}</p>
            </div>
            <Link href="/payments" className="rounded-2xl bg-ink-soft px-3 py-2.5 hover:bg-white/15">
              <p className="text-xs text-white/70">Por cobrar · {receivables.length} pedido{receivables.length === 1 ? "" : "s"}</p>
              <p className="font-bold text-[#ff9aa0]" data-testid="d-owed">{formatMoney(owed, cur)}</p>
            </Link>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Ventas del mes" value={formatMoney(salesMonth.sales, cur)} hint={`Utilidad bruta ${formatMoney(salesMonth.sales - salesMonth.cost, cur)}`} testId="d-sales-month" />
          <Stat label="Cobrado del mes" value={formatMoney(paidMonth.total, cur)} hint={`Gastos ${formatMoney(expMonth.total, cur)}`} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <section aria-labelledby="upcoming-title">
            <div className="mb-2 flex items-baseline justify-between px-1">
              <h2 id="upcoming-title" className="font-display text-lg font-extrabold">Próximas entregas</h2>
              <Link href="/orders" className="text-sm font-bold text-primary">Ver todo</Link>
            </div>
            <Card>
              <CardContent className="py-1 sm:py-1">
                {upcoming.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">No hay entregas en los próximos 7 días. <Link className="font-semibold text-primary" href="/orders/new">Captura un pedido</Link>.</p>
                ) : (
                  <ul className="divide-y divide-border" aria-label="Por entregar">
                    {upcoming.map((o, idx) => {
                      const name = o.customer?.name ?? "Sin cliente";
                      const late = o.delivery_at && o.delivery_at < now;
                      return (
                        <li key={o.id}>
                          <Link href={`/orders/${o.id}`} className="flex items-center gap-3 py-3">
                            <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}>{initials(name)}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[15px] font-bold">{name}</span>
                              <span className={`block text-[13px] ${late ? "font-semibold text-destructive" : "text-muted-foreground"}`}>#{o.order_number} · {formatDateTime(o.delivery_at, tz)}</span>
                            </span>
                            <Badge variant={ORDER_STATUS_VARIANT[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </section>
          {alerts.low.length || alerts.expiring.length ? (
            <Card>
              <CardHeader><CardTitle>Inventario</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {alerts.low.length ? (
                  <Link href="/inventory?show=low" className="flex items-center gap-2 rounded-xl bg-warning-soft px-3 py-2.5 font-semibold text-warning"><AlertTriangle className="size-4" /> {alerts.low.length} insumo{alerts.low.length === 1 ? "" : "s"} con stock bajo</Link>
                ) : null}
                {alerts.expiring.length ? (
                  <Link href="/inventory?show=expiring" className="flex items-center gap-2 rounded-xl bg-primary-soft px-3 py-2.5 font-semibold text-destructive"><CalendarClock className="size-4" /> {alerts.expiring.length} lote{alerts.expiring.length === 1 ? "" : "s"} por caducar{expired ? ` (${expired} ya caducado${expired === 1 ? "" : "s"})` : ""}</Link>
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
                    {s.done ? <CheckCircle2 className="mt-0.5 size-4 text-success" /> : <Circle className="mt-0.5 size-4 text-muted-foreground" />}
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
      <Link
        href="/orders/new"
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-30 flex items-center gap-2 rounded-full bg-caramel px-5 py-3.5 text-[15px] font-extrabold text-white shadow-[0_10px_24px_-6px_rgba(229,72,77,0.6)] md:hidden"
      >
        <Plus className="size-5" strokeWidth={2.6} /> Nuevo pedido
      </Link>
    </>
  );
}

const AVATAR_TONES = ["bg-primary-soft text-primary", "bg-[#e8f0fd] text-[#2856b8]", "bg-success-soft text-success", "bg-warning-soft text-warning"];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "#";
}

function Stat({ label, value, hint, href, testId, className = "" }: { label: string; value: string; hint?: string; href?: string; testId?: string; className?: string }) {
  const body = (
    <>
      <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
      <p className="text-[1.35rem] font-extrabold tracking-tight" data-testid={testId}>{value}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </>
  );
  const cls = `rounded-[1.25rem] bg-card p-4 shadow-[0_1px_2px_rgba(23,23,26,0.06)] ${className}`;
  return href ? <Link href={href} className={`${cls} hover:bg-accent`}>{body}</Link> : <div className={cls}>{body}</div>;
}
