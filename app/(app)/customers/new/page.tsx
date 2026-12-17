import type { Metadata } from "next";
import { CustomerForm } from "@/features/customers/customer-form";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Nuevo cliente" };

export default function NewCustomerPage() {
  return (
    <>
      <PageHeader title="Nuevo cliente" description="Después podrás agregar uno o varios perfiles fiscales." />
      <Card><CardContent className="pt-5"><CustomerForm /></CardContent></Card>
    </>
  );
}
