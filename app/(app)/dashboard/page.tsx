import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, BarChart3, CalendarClock, CheckCircle2, Circle } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import { NAV_ITEMS, isAvailable } from "@/lib/navigation";
import { setupProgress } from "@/features/dashboard/queries";
import { inventoryAlerts } from "@/features/inventory/queries";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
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
  const [steps, alerts] = await Promise.all([setupProgress(business.id), inventoryAlerts(business.id)]);
  const expired = alerts.expiring.filter((l) => l.days_left < 0).length;
  return (
    <>
      <PageHeader title={greeting(business.timezone)} description={business.name} />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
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
        <EmptyState
          icon={BarChart3}
          title="Aún no hay ventas que mostrar"
          description="Aquí verás ventas del día y del mes, pedidos pendientes, saldos por cobrar e insumos por agotarse en cuanto registres tus primeros pedidos."
        />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Primeros pasos</CardTitle>
          </CardHeader>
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
            <p className="mt-4 text-xs text-muted-foreground">
              Los módulos se van activando por fases. Revisa los <Link className="underline" href="/settings">ajustes del negocio</Link> mientras tanto.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
