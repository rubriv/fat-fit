import type { Metadata } from "next";
import { requireTenant } from "@/lib/tenant";
import { listCategories } from "@/features/categories/queries";
import { ProductForm } from "@/features/products/product-form";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NewProductPage() {
  const { business } = await requireTenant();
  const categories = await listCategories(business.id, "product");
  return (
    <>
      <PageHeader title="Nuevo producto" description="Después podrás agregar sus presentaciones, empaques y foto." />
      <Card><CardContent className="pt-5"><ProductForm categories={categories} /></CardContent></Card>
    </>
  );
}
