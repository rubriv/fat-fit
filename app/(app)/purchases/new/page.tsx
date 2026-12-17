import type { Metadata } from "next";
import Link from "next/link";
import { requireTenant } from "@/lib/tenant";
import { listSupplierOptions } from "@/features/purchases/queries";
import { NewPurchaseForm } from "@/features/purchases/purchase-forms";
import { todayIn } from "@/lib/domain/dates";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Nueva compra" };

export default async function NewPurchasePage() {
  const { business } = await requireTenant();
  const suppliers = await listSupplierOptions(business.id);
  return (
    <>
      <PageHeader title="Nueva compra" description="Primero el proveedor; después agregas lo que compraste." />
      <Card>
        <CardContent className="pt-5">
          {suppliers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Primero <Link className="underline" href="/suppliers/new">da de alta un proveedor</Link>.</p>
          ) : (
            <NewPurchaseForm suppliers={suppliers} today={todayIn(business.timezone)} />
          )}
        </CardContent>
      </Card>
    </>
  );
}
