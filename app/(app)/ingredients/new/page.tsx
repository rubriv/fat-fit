import type { Metadata } from "next";
import { requireTenant } from "@/lib/tenant";
import { listCategories } from "@/features/categories/queries";
import { IngredientForm } from "@/features/ingredients/ingredient-form";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Nuevo ingrediente" };

export default async function NewIngredientPage() {
  const { business } = await requireTenant();
  const categories = await listCategories(business.id, "ingredient");
  return (
    <>
      <PageHeader title="Nuevo ingrediente" />
      <Card><CardContent className="pt-5"><IngredientForm categories={categories} /></CardContent></Card>
    </>
  );
}
