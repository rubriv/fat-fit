import type { Metadata } from "next";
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
      <Card><CardContent className="pt-5"><NewOrderForm customers={customers} /></CardContent></Card>
    </>
  );
}
