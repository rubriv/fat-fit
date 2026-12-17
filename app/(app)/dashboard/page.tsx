import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { BarChart3, CheckCircle2, Circle } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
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

const SETUP_STEPS = [
  { label: "Registrar tu negocio", done: true },
  { label: "Dar de alta ingredientes y proveedores", done: false },
  { label: "Crear productos, presentaciones y recetas", done: false },
  { label: "Registrar tu primera compra", done: false },
  { label: "Capturar tu primer pedido", done: false },
];

export default async function DashboardPage() {
  const { business } = await requireTenant();
  await connection(); // greeting depends on the current time
  return (
    <>
      <PageHeader title={greeting(business.timezone)} description={business.name} />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <EmptyState
          icon={BarChart3}
          title="Aún no hay ventas que mostrar"
          description="Aquí verás ventas del día y del mes, pedidos pendientes, saldos por cobrar e insumos por agotarse en cuanto registres tus primeros pedidos."
        />
        <Card>
          <CardHeader>
            <CardTitle>Primeros pasos</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {SETUP_STEPS.map((s) => (
                <li key={s.label} className="flex items-start gap-2 text-sm">
                  {s.done ? <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" /> : <Circle className="mt-0.5 size-4 text-muted-foreground" />}
                  <span className={s.done ? "text-muted-foreground line-through" : ""}>{s.label}</span>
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
