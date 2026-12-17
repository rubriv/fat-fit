import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { IdParams } from "@/lib/page-props";
import { listCategories } from "@/features/categories/queries";
import { listIngredientOptions } from "@/features/ingredients/queries";
import { getProduct } from "@/features/products/queries";
import { getActiveRecipeSummary } from "@/features/recipes/queries";
import { removePackaging } from "@/features/products/actions";
import { ProductForm } from "@/features/products/product-form";
import { ProductImage } from "@/features/products/product-image";
import { VariantDialog } from "@/features/products/variant-dialog";
import { AddPackagingForm } from "@/features/products/packaging-form";
import { formatMoney } from "@/lib/domain/money";
import { UNIT_LABELS } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { ActiveBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Producto" };

export default async function ProductPage({ params }: { params: IdParams }) {
  const { id } = await params;
  const { business } = await requireTenant();
  const [{ product, imageUrl, variants }, categories, packaging, recipe] = await Promise.all([
    getProduct(business.id, id),
    listCategories(business.id, "product"),
    listIngredientOptions(business.id, "packaging"),
    getActiveRecipeSummary(id),
  ]);
  const cur = business.currency;
  return (
    <>
      <PageHeader title={product.name} />
      {recipe ? (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-md">
          <div className="rounded-[1.25rem] bg-card p-4 shadow-[0_1px_2px_rgba(23,23,26,0.06)]">
            <p className="text-[13px] font-medium text-muted-foreground">Costo por {product.unit_label}</p>
            <p className="text-xl font-extrabold">{formatMoney(Number(recipe.unit_cost ?? 0), cur)}</p>
          </div>
          <Link href={`/products/${product.id}/recipe`} className="rounded-[1.25rem] bg-card p-4 shadow-[0_1px_2px_rgba(23,23,26,0.06)] hover:bg-accent">
            <p className="text-[13px] font-medium text-muted-foreground">Receta activa</p>
            <p className="text-xl font-extrabold text-primary">v{recipe.version_no} ›</p>
          </Link>
        </div>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-[2fr_3fr]">
        <Card className="h-fit">
          <CardContent className="space-y-6 pt-5">
            <ProductImage businessId={business.id} productId={product.id} imageUrl={imageUrl} name={product.name} />
            <ProductForm product={product} categories={categories} />
          </CardContent>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Presentaciones</CardTitle>
                <CardDescription>Precio y empaque de cada forma de venta.</CardDescription>
              </div>
              <VariantDialog productId={product.id} unitLabel={product.unit_label} />
            </CardHeader>
            <CardContent>
              {variants.length === 0 ? (
                <p className="text-sm text-muted-foreground">Agrega al menos una presentación para poder venderlo.</p>
              ) : (
                <ul className="space-y-3">
                  {variants.map((v) => (
                    <li key={v.id} className="rounded-2xl bg-muted p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold">{v.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {Number(v.units_per_variant)} {product.unit_label}{Number(v.units_per_variant) === 1 ? "" : "s"}
                            {v.sku ? ` · SKU ${v.sku}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="text-lg font-extrabold">{formatMoney(Number(v.price), cur)}</p>
                            <ActiveBadge active={v.is_active} />
                          </div>
                          <VariantDialog productId={product.id} unitLabel={product.unit_label} variant={v} />
                        </div>
                      </div>
                      <div className="mt-3 space-y-2 border-t border-input pt-3">
                        <p className="text-xs font-medium text-muted-foreground">
                          Empaque{v.packaging.length ? ` · costo ${formatMoney(v.packaging_cost, cur)}` : ""}
                        </p>
                        {v.packaging.map((pk) => (
                          <div key={pk.id} className="flex items-center justify-between text-sm">
                            <span>{pk.ingredient?.name} × {Number(pk.quantity)} {pk.ingredient ? UNIT_LABELS[pk.ingredient.base_unit] : ""}</span>
                            <ConfirmAction
                              action={removePackaging.bind(null, product.id, pk.id)}
                              title="¿Quitar empaque?"
                              description="Solo afecta pedidos futuros."
                              confirmLabel="Quitar"
                              triggerLabel={<X />}
                              variant="ghost"
                              size="sm"
                            />
                          </div>
                        ))}
                        <AddPackagingForm productId={product.id} variantId={v.id} options={packaging} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Receta y costos</CardTitle>
                <CardDescription>
                  {recipe
                    ? `Versión ${recipe.version_no} · rinde ${Number(recipe.yield_qty)} · ${formatMoney(Number(recipe.unit_cost ?? 0), cur)} por ${product.unit_label}${recipe.has_missing_costs ? " (faltan costos)" : ""}`
                    : "Sin receta activa todavía."}
                </CardDescription>
              </div>
              <Button asChild variant="outline"><Link href={`/products/${product.id}/recipe`}>{recipe ? "Ver receta" : "Crear receta"}</Link></Button>
            </CardHeader>
          </Card>
        </div>
      </div>
    </>
  );
}
