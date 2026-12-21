import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import { listCustomerOptions, listVariantOptions } from "@/features/orders/queries";
import { NewOrderForm } from "@/features/orders/order-forms";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Nuevo pedido" };

export default async function NewOrderPage() {
  const { business } = await requireTenant();
  const [customers, variants] = await Promise.all([listCustomerOptions(business.id), listVariantOptions(business.id)]);
  return (
    <>
      <nav aria-label="Ruta" className="mb-3 text-[13px] text-muted-foreground">
        <Link href="/orders" className="inline-flex items-center gap-1 font-semibold hover:text-foreground"><ArrowLeft className="size-3.5" /> Pedidos</Link>
      </nav>
      <PageHeader title="Nuevo pedido" description="Cliente, entrega y productos en una sola pantalla." />
      <NewOrderForm customers={customers} variants={variants} currency={business.currency} />
    </>
  );
}
