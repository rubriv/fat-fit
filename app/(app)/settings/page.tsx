import type { Metadata } from "next";
import { requireTenant, canManageBusiness } from "@/lib/tenant";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BusinessSettingsForm } from "./business-settings-form";

export const metadata: Metadata = { title: "Ajustes" };

const ROLE_LABEL = { owner: "Dueño", admin: "Administrador", staff: "Equipo" } as const;

export default async function SettingsPage() {
  const { business, role, email } = await requireTenant();
  return (
    <>
      <PageHeader title="Ajustes" description="Datos y reglas de tu negocio." />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Negocio</CardTitle>
            <CardDescription>Estos ajustes aplican para todos los usuarios del negocio.</CardDescription>
          </CardHeader>
          <CardContent>
            <BusinessSettingsForm business={business} canEdit={canManageBusiness(role)} />
          </CardContent>
        </Card>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Tu cuenta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="break-all">{email}</p>
            <Badge>{ROLE_LABEL[role]}</Badge>
            <p className="text-xs text-muted-foreground">Moneda: {business.currency}</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
