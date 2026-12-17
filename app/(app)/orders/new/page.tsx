import type { Metadata } from "next";
import Link from "next/link";
import { requireTenant } from "@/lib/tenant";
import { listCustomerOptions } from "@/features/orders/queries";
import { NewOrderForm } from "@/features/orders/order-forms";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Nuevo pedido" };

export default async function NewOrderPage() {
  const { business } = await requireTenant();
  const customers = await listCustomerOptions(business.id);
  return (
    <>
      <PageHeader title="Nuevo pedido" description="Primero los datos de entrega; después agregas los productos." />
      <Card>
        <CardContent className="pt-5">
          {customers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Cada pedido es de un cliente. Primero <Link className="underline" href="/customers/new">da de alta un cliente</Link>.</p>
          ) : (
            <>
              <NewOrderForm customers={customers} />
              <p className="mt-4 text-xs text-muted-foreground">¿Cliente nuevo? <Link className="underline" href="/customers/new">Dalo de alta aquí</Link> y vuelve.</p>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}
