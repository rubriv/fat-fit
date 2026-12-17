import type { Metadata } from "next";
import { SupplierForm } from "@/features/suppliers/supplier-form";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Nuevo proveedor" };

export default function NewSupplierPage() {
  return (
    <>
      <PageHeader title="Nuevo proveedor" />
      <Card><CardContent className="pt-5"><SupplierForm /></CardContent></Card>
    </>
  );
}
