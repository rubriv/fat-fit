import type { Metadata } from "next";
import Link from "next/link";
import { requireTenant } from "@/lib/tenant";
import type { IdParams } from "@/lib/page-props";
import { getSupplier } from "@/features/suppliers/queries";
import { listIngredientOptions } from "@/features/ingredients/queries";
import { SupplierForm } from "@/features/suppliers/supplier-form";
import { AddPresentationDialog } from "@/features/suppliers/presentation-dialog";
import { RecordPriceDialog } from "@/features/suppliers/price-dialog";
import { setPresentationActive } from "@/features/suppliers/actions";
import { formatMoney, formatUnitCost } from "@/lib/domain/money";
import { UNIT_LABELS } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Proveedor" };

const dateFmt = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" });

export default async function SupplierPage({ params }: { params: IdParams }) {
  const { id } = await params;
  const { business } = await requireTenant();
  const [{ supplier, presentations }, ingredients] = await Promise.all([getSupplier(business.id, id), listIngredientOptions(business.id)]);
  const cur = business.currency;
  return (
    <>
      <PageHeader title={supplier.name} />
      <div className="grid gap-4 xl:grid-cols-[2fr_3fr]">
        <Card className="h-fit">
          <CardContent className="pt-5"><SupplierForm supplier={supplier} /></CardContent>
        </Card>
        <Card className="h-fit">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Presentaciones y precios</CardTitle>
            <AddPresentationDialog supplierId={supplier.id} ingredients={ingredients} />
          </CardHeader>
          <CardContent>
            {presentations.length === 0 ? (
              <p className="text-sm text-muted-foreground">Agrega lo que te vende este proveedor para comparar precios.</p>
            ) : (
              <ul className="space-y-4">
                {presentations.map((p) => {
                  const [latest, previous] = p.prices;
                  const change = latest && previous ? (Number(latest.package_price) - Number(previous.package_price)) / Number(previous.package_price) : null;
                  const baseUnit = p.ingredient ? UNIT_LABELS[p.ingredient.base_unit] : "";
                  return (
                    <li key={p.id} className="rounded-xl border border-border p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-medium">
                            {p.ingredient ? <Link className="hover:underline" href={`/ingredients/${p.ingredient.id}`}>{p.ingredient.name}</Link> : null}
                            <span className="text-muted-foreground"> · {p.presentation}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {Number(p.package_qty)} {UNIT_LABELS[p.purchase_unit]}{p.supplier_code ? ` · Código ${p.supplier_code}` : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          {latest ? (
                            <>
                              <p className="font-medium">{formatMoney(Number(latest.package_price), cur)}</p>
                              <p className="text-xs text-muted-foreground">{formatUnitCost(Number(latest.base_unit_cost), baseUnit, cur)}</p>
                            </>
                          ) : <Badge variant="muted">Sin precio</Badge>}
                          {change !== null && change !== 0 ? (
                            <Badge variant={change > 0 ? "danger" : "success"}>{change > 0 ? "▲" : "▼"} {Math.abs(change * 100).toFixed(1)}%</Badge>
                          ) : null}
                        </div>
                      </div>
                      {p.prices.length > 0 ? (
                        <details className="mt-2 text-xs">
                          <summary className="cursor-pointer text-muted-foreground">Historial ({p.prices.length})</summary>
                          <ul className="mt-2 space-y-1">
                            {p.prices.map((h) => (
                              <li key={h.id} className="flex justify-between">
                                <span>{dateFmt.format(new Date(h.recorded_at))}{h.source === "purchase" ? " · compra" : ""}</span>
                                <span>{formatMoney(Number(h.package_price), cur)}</span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : null}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <RecordPriceDialog supplierIngredientId={p.id} presentation={p.presentation} />
                        <ConfirmAction
                          action={setPresentationActive.bind(null, p.id, !p.is_active)}
                          title={p.is_active ? "¿Desactivar presentación?" : "¿Activar presentación?"}
                          description="El historial de precios se conserva."
                          confirmLabel={p.is_active ? "Desactivar" : "Activar"}
                          triggerLabel={p.is_active ? "Desactivar" : "Activar"}
                          size="sm"
                          variant="ghost"
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
