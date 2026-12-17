import type { Metadata } from "next";
import Link from "next/link";
import { requireTenant } from "@/lib/tenant";
import type { IdParams } from "@/lib/page-props";
import { listCategories } from "@/features/categories/queries";
import { getIngredient } from "@/features/ingredients/queries";
import { IngredientForm } from "@/features/ingredients/ingredient-form";
import { formatQty, UNIT_LABELS } from "@/lib/domain/units";
import { formatMoney, formatUnitCost } from "@/lib/domain/money";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Ingrediente" };

export default async function IngredientPage({ params }: { params: IdParams }) {
  const { id } = await params;
  const { business } = await requireTenant();
  const [{ ingredient, stock, isLow, unitLocked, offers }, categories] = await Promise.all([
    getIngredient(business.id, id),
    listCategories(business.id, "ingredient"),
  ]);
  const unit = ingredient.base_unit;
  return (
    <>
      <PageHeader title={ingredient.name} description={`Stock actual: ${formatQty(stock, unit)}`} actions={isLow ? <Badge variant="warning">Stock bajo</Badge> : null} />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <CardContent className="pt-5">
            <IngredientForm ingredient={ingredient} categories={categories} unitLocked={unitLocked} />
          </CardContent>
        </Card>
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Proveedores y precios</CardTitle>
            <CardDescription>
              Costo de referencia: {ingredient.reference_unit_cost != null ? formatUnitCost(Number(ingredient.reference_unit_cost), UNIT_LABELS[unit], business.currency) : "aún sin compras"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {offers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Agrega presentaciones desde la ficha de cada <Link className="underline" href="/suppliers">proveedor</Link>.</p>
            ) : (
              <ul className="space-y-3">
                {offers.map((o, i) => (
                  <li key={o.supplier_ingredient_id} className="flex items-start justify-between gap-3 text-sm">
                    <div>
                      <Link href={`/suppliers/${o.supplier_id}`} className="font-medium hover:underline">{o.supplier_name}</Link>
                      <p className="text-xs text-muted-foreground">{o.presentation} · {formatMoney(Number(o.package_price), business.currency)}</p>
                    </div>
                    <div className="text-right">
                      <p>{formatUnitCost(Number(o.base_unit_cost), UNIT_LABELS[unit], business.currency)}</p>
                      {i === 0 && offers.length > 1 ? <Badge variant="success">Más barato</Badge> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
