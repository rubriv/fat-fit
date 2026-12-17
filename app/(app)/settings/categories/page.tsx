import type { Metadata } from "next";
import { requireTenant } from "@/lib/tenant";
import { listCategories } from "@/features/categories/queries";
import { setCategoryActive } from "@/features/categories/actions";
import { AddCategoryForm } from "@/features/categories/category-form";
import { CATEGORY_KINDS, CATEGORY_KIND_LABEL } from "@/features/categories/schemas";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Categorías" };

export default async function CategoriesPage() {
  const { business } = await requireTenant();
  const lists = await Promise.all(CATEGORY_KINDS.map((k) => listCategories(business.id, k, true)));
  return (
    <>
      <PageHeader title="Categorías" description="Para agrupar productos, ingredientes y gastos." />
      <div className="grid gap-4 lg:grid-cols-3">
        {CATEGORY_KINDS.map((kind, i) => (
          <Card key={kind}>
            <CardHeader><CardTitle>{CATEGORY_KIND_LABEL[kind]}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <AddCategoryForm kind={kind} />
              {lists[i].length === 0 ? <p className="text-sm text-muted-foreground">Sin categorías.</p> : (
                <ul className="divide-y divide-border">
                  {lists[i].map((c) => (
                    <li key={c.id} className="flex items-center justify-between py-2 text-sm">
                      <span className={c.is_active ? "" : "text-muted-foreground line-through"}>{c.name}</span>
                      <ConfirmAction
                        action={setCategoryActive.bind(null, c.id, !c.is_active)}
                        title={c.is_active ? `¿Desactivar “${c.name}”?` : `¿Activar “${c.name}”?`}
                        description="Los registros que ya la usan la conservan."
                        confirmLabel={c.is_active ? "Desactivar" : "Activar"}
                        triggerLabel={c.is_active ? "Desactivar" : "Activar"}
                        variant="ghost"
                        size="sm"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
