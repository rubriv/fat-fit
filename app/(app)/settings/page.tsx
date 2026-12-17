import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Tags } from "lucide-react";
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
          <CardContent className="border-t border-border pt-4">
            <Link href="/settings/categories" className="flex items-center gap-3 rounded-xl px-1 py-2 text-sm font-medium hover:bg-accent">
              <Tags className="size-4 text-primary" /> <span className="flex-1">Categorías</span> <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
