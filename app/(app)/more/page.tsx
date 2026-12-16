import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, LogOut } from "lucide-react";
import { NAV_ITEMS, isAvailable } from "@/lib/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/(auth)/actions";
import { requireTenant } from "@/lib/tenant";
import { BusinessSwitcher } from "@/components/layout/business-switcher";

export const metadata: Metadata = { title: "Más" };

export default async function MorePage() {
  const ctx = await requireTenant();
  return (
    <>
      <PageHeader title="Más" description={ctx.email} />
      <div className="mb-4"><BusinessSwitcher current={ctx.business.id} businesses={ctx.businesses} /></div>
      <Card className="divide-y divide-border overflow-hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const row = (
            <>
              <Icon className="size-5 text-primary" />
              <span className="flex-1">{item.label}</span>
              {isAvailable(item) ? <ChevronRight className="size-4 text-muted-foreground" /> : <span className="text-xs text-muted-foreground">Pronto</span>}
            </>
          );
          return isAvailable(item) ? (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-accent">{row}</Link>
          ) : (
            <div key={item.href} className="flex items-center gap-3 px-4 py-3.5 opacity-60" aria-disabled="true">{row}</div>
          );
        })}
      </Card>
      <form action={signOut} className="mt-6">
        <Button variant="outline" className="w-full" type="submit"><LogOut /> Cerrar sesión</Button>
      </form>
    </>
  );
}
