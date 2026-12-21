import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, X } from "lucide-react";
import { canManageBusiness, requireTenant } from "@/lib/tenant";
import type { IdParams, SearchParams } from "@/lib/page-props";
import { getRecipePage } from "@/features/recipes/queries";
import { activateVersion, deleteDraft, removeItem } from "@/features/recipes/actions";
import { AddItemForm, DraftForm, ItemEditForm, NewVersionForm } from "@/features/recipes/recipe-forms";
import { calcSchema, VERSION_STATUS_LABEL } from "@/features/recipes/schemas";
import { costChange, costRecipe, costVariant, scaleRecipe } from "@/lib/domain/costing";
import { formatMoney } from "@/lib/domain/money";
import { formatQty } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Receta" };

const pct = (n: number) => `${n > 0 ? "▲" : n < 0 ? "▼" : ""} ${Math.abs(n * 100).toFixed(1)}%`.trim();

type Version = Awaited<ReturnType<typeof getRecipePage>>["versions"][number];

function costOf(v: Version, priceOf: (ingredientId: string) => number | null) {
  return costRecipe(
    v.items.map((i) => ({ ingredientId: i.ingredient_id, quantityBase: Number(i.quantity_base), unitCost: priceOf(i.ingredient_id) })),
    Number(v.yield_qty),
  );
}

export default async function RecipePage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { business, role } = await requireTenant();
  const data = await getRecipePage(business.id, id);
  const { product, versions, cheapest, currentCost, stock, variants, ingredientOptions } = data;
  const cur = business.currency;
  const unitLabel = product.unit_label;
  const canManage = canManageBusiness(role);

  const current = (ingredientId: string) => currentCost.get(ingredientId)?.cost ?? null;
  const best = (ingredientId: string) => cheapest.get(ingredientId)?.cost ?? current(ingredientId);

  const active = versions.find((v) => v.status === "active");
  const draft = versions.find((v) => v.status === "draft");
  const activeCost = active && active.items.length ? costOf(active, current) : null;
  const activeBest = active && active.items.length ? costOf(active, best) : null;
  const draftCost = draft && draft.items.length ? costOf(draft, current) : null;
  const nameOf = new Map(versions.flatMap((v) => v.items.map((i) => [i.ingredient_id, i.ingredient?.name ?? ""] as const)));

  const calc = calcSchema.safeParse({ qty: typeof sp.qty === "string" ? sp.qty : "" });
  const calcQty = calc.success ? calc.data.qty : null;
  const calcRows = active && calcQty
    ? scaleRecipe(active.items.map((i) => ({ ...i, quantityBase: Number(i.quantity_base) })), Number(active.yield_qty), calcQty).map((r) => {
        const have = stock.get(r.ingredient_id) ?? 0;
        return { ...r, have, missing: Math.max(0, Math.round((r.required - have) * 10_000) / 10_000) };
      })
    : [];

  return (
    <>
      <Link href={`/products/${product.id}`} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {product.name}
      </Link>
      <PageHeader title={`Receta · ${product.name}`} description="Cada cambio crea una versión nueva; las producciones guardan la versión y el costo que usaron." />

      <div className="grid gap-4 xl:grid-cols-2">
        {/* Active version */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>{active ? `Receta activa · v${active.version_no}` : "Sin receta activa"}</CardTitle>
            <CardDescription>
              {active
                ? `Rinde ${Number(active.yield_qty).toLocaleString("es-MX")} ${unitLabel}s por tanda.${active.notes ? ` ${active.notes}` : ""}`
                : "Arma un borrador con ingredientes y actívalo para poder producir y calcular costos."}
            </CardDescription>
          </CardHeader>
          {active && activeCost && activeBest ? (
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label={`Costo por ${unitLabel}`} value={formatMoney(activeCost.unitCost, cur)} testId="unit-cost" />
                <Stat label="Costo por tanda" value={formatMoney(activeCost.batchCost, cur)} />
                <Stat label="Con proveedor más barato" value={formatMoney(activeBest.unitCost, cur)} hint={activeBest.unitCost < activeCost.unitCost ? `Ahorras ${formatMoney(activeCost.unitCost - activeBest.unitCost, cur)} por ${unitLabel}` : "Ya estás en el mejor precio"} />
                <Stat label="Ingredientes" value={String(active.items.length)} />
              </div>
              {activeCost.missingCosts.length ? (
                <p className="flex items-center gap-2 rounded-xl bg-warning-soft p-3 text-sm text-warning">
                  <AlertTriangle className="size-4 shrink-0" />
                  Sin costo: {activeCost.missingCosts.map((i) => nameOf.get(i)).join(", ")}. Registra un precio con algún proveedor.
                </p>
              ) : null}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr><th className="py-2 pr-3 font-medium">Ingrediente</th><th className="pr-3 font-medium">Cantidad</th><th className="pr-3 text-right font-medium">Costo actual</th><th className="pr-3 text-right font-medium">%</th><th className="text-right font-medium">Más barato</th></tr>
                  </thead>
                  <tbody>
                    {active.items.map((i) => {
                      const line = activeCost.lines.find((l) => l.ingredientId === i.ingredient_id);
                      const cheap = cheapest.get(i.ingredient_id);
                      return (
                        <tr key={i.id} className="border-t border-border">
                          <td className="py-2.5 pr-3"><span className="font-semibold">{i.ingredient?.name}</span>{line ? <span className="mt-1.5 block h-1.5 w-full max-w-32 rounded-full bg-muted" aria-hidden="true"><span className="block h-1.5 rounded-full bg-caramel" style={{ width: `${Math.round(line.share * 100)}%` }} /></span> : null}</td>
                          <td className="pr-3 whitespace-nowrap">{formatQty(Number(i.quantity), i.unit)}</td>
                          <td className="pr-3 text-right">{current(i.ingredient_id) === null ? "—" : formatMoney(line?.cost ?? 0, cur)}</td>
                          <td className="pr-3 text-right text-muted-foreground">{line ? `${(line.share * 100).toFixed(0)}%` : ""}</td>
                          <td className="text-right text-xs text-muted-foreground">
                            {cheap ? <>{formatMoney(Number(i.quantity_base) * cheap.cost, cur)}<br />{cheap.supplier}</> : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          ) : null}
        </Card>

        {/* Draft editor */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>{draft ? `Borrador · v${draft.version_no}` : "Nueva versión"}</CardTitle>
            <CardDescription>
              {draft ? "Edita libremente; nada cambia hasta que lo actives." : active ? "Copia la receta activa para cambiar cantidades o ingredientes." : "Empieza indicando cuántas piezas salen por tanda."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!draft ? (
              <NewVersionForm productId={product.id} copyFrom={active?.id} defaultYield={Number(active?.yield_qty ?? 12)} unitLabel={unitLabel} />
            ) : (
              <>
                <DraftForm productId={product.id} versionId={draft.id} yieldQty={Number(draft.yield_qty)} notes={draft.notes} unitLabel={unitLabel} />
                {draft.items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Agrega los ingredientes para una tanda.</p>
                ) : (
                  <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Ingredientes del borrador">
                    {draft.items.map((i) => (
                      <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                        <div className="min-w-32">
                          <p className="font-medium">{i.ingredient?.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {current(i.ingredient_id) === null || !draftCost ? "Sin costo" : formatMoney(draftCost.lines.find((l) => l.ingredientId === i.ingredient_id)?.cost ?? 0, cur)}
                          </p>
                        </div>
                        <div className="flex items-start gap-1">
                          <ItemEditForm productId={product.id} itemId={i.id} quantity={Number(i.quantity)} unit={i.unit} baseUnit={i.ingredient?.base_unit ?? i.unit} name={i.ingredient?.name ?? ""} />
                          <ConfirmAction action={removeItem.bind(null, product.id, i.id)} title="¿Quitar ingrediente?" description={`Se quita ${i.ingredient?.name ?? ""} del borrador.`} confirmLabel="Quitar" triggerLabel={<X aria-label={`Quitar ${i.ingredient?.name ?? ""}`} />} variant="ghost" size="sm" />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <AddItemForm productId={product.id} versionId={draft.id} options={ingredientOptions.filter((o) => !draft.items.some((i) => i.ingredient_id === o.id))} />
                {draftCost ? (
                  <p className="text-sm" data-testid="draft-cost">
                    Costo del borrador: <strong>{formatMoney(draftCost.unitCost, cur)}</strong> por {unitLabel}
                    {activeCost ? <span className="text-muted-foreground"> · vs activa {pct(costChange(activeCost.unitCost, draftCost.unitCost) ?? 0)}</span> : null}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  {canManage ? (
                    <ConfirmAction
                      action={activateVersion.bind(null, product.id, draft.id)}
                      title={`¿Activar la versión ${draft.version_no}?`}
                      description="Las producciones nuevas usarán esta receta. La versión anterior queda en el historial y ya no se podrá editar esta."
                      confirmLabel="Activar"
                      triggerLabel="Activar versión"
                      variant="default"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">Pide al dueño o a un administrador que active esta versión.</p>
                  )}
                  <ConfirmAction action={deleteDraft.bind(null, product.id, draft.id)} title="¿Descartar borrador?" description="Se borran los cambios de este borrador. La receta activa no cambia." confirmLabel="Descartar" triggerLabel="Descartar borrador" destructive />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Variant costs */}
        <Card>
          <CardHeader>
            <CardTitle>Costo y margen por presentación</CardTitle>
            <CardDescription>Producto según la receta activa + empaque, a precios actuales.</CardDescription>
          </CardHeader>
          <CardContent>
            {!activeCost ? (
              <p className="text-sm text-muted-foreground">Se calcula cuando haya una receta activa.</p>
            ) : variants.length === 0 ? (
              <p className="text-sm text-muted-foreground">Este producto no tiene presentaciones.</p>
            ) : (
              <ul className="space-y-2">
                {variants.map((v) => {
                  const c = costVariant(activeCost.unitCost, Number(v.units_per_variant), Number(v.packaging_cost ?? 0), Number(v.price));
                  return (
                    <li key={v.variant_id} className="rounded-xl border border-border p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">{v.name}</p>
                        <Badge variant={c.margin < 0 ? "danger" : (c.marginPct ?? 0) < 0.3 ? "warning" : "success"}>
                          Margen {formatMoney(c.margin, cur)}{c.marginPct !== null ? ` · ${(c.marginPct * 100).toFixed(0)}%` : ""}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Precio {formatMoney(Number(v.price), cur)} · producto {formatMoney(c.productCost, cur)} · empaque {formatMoney(c.packagingCost, cur)} · costo total {formatMoney(c.totalCost, cur)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Production calculator */}
        <Card>
          <CardHeader>
            <CardTitle>Calculadora de producción</CardTitle>
            <CardDescription>¿Qué necesito para hacer cierta cantidad y me alcanza el inventario?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!active ? (
              <p className="text-sm text-muted-foreground">Disponible cuando haya una receta activa.</p>
            ) : (
              <>
                <form method="get" className="flex items-end gap-2">
                  <div className="w-36 space-y-1.5">
                    <Label htmlFor="calc-qty">{unitLabel}s a producir</Label>
                    <Input id="calc-qty" name="qty" inputMode="decimal" defaultValue={typeof sp.qty === "string" ? sp.qty : ""} />
                  </div>
                  <Button type="submit" variant="outline">Calcular</Button>
                </form>
                {typeof sp.qty === "string" && !calc.success ? <p className="text-xs text-destructive">Escribe una cantidad mayor a 0.</p> : null}
                {calcRows.length ? (
                  <>
                    <table className="w-full text-sm" aria-label="Ingredientes necesarios">
                      <thead className="text-left text-xs text-muted-foreground">
                        <tr><th className="py-2 pr-3 font-medium">Ingrediente</th><th className="pr-3 text-right font-medium">Necesitas</th><th className="pr-3 text-right font-medium">Tienes</th><th className="text-right font-medium">Falta</th></tr>
                      </thead>
                      <tbody>
                        {calcRows.map((r) => {
                          const u = r.ingredient?.base_unit ?? r.unit;
                          return (
                            <tr key={r.id} className="border-t border-border">
                              <td className="py-2 pr-3">{r.ingredient?.name}</td>
                              <td className="pr-3 text-right whitespace-nowrap">{formatQty(r.required, u)}</td>
                              <td className="pr-3 text-right whitespace-nowrap">{formatQty(r.have, u)}</td>
                              <td className={`text-right whitespace-nowrap ${r.missing > 0 ? "font-medium text-destructive" : "text-success"}`}>{r.missing > 0 ? formatQty(r.missing, u) : "OK"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <p className="text-sm" data-testid="calc-summary">
                      {calcRows.some((r) => r.missing > 0)
                        ? `Te faltan ${calcRows.filter((r) => r.missing > 0).length} ingrediente(s) para ${calcQty} ${unitLabel}s.`
                        : `Te alcanza para ${calcQty} ${unitLabel}s.`}
                      {activeCost ? ` Costo estimado ${formatMoney(activeCost.unitCost * (calcQty ?? 0), cur)}.` : ""}
                    </p>
                  </>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>

        {/* History */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Historial de versiones</CardTitle>
            <CardDescription>Costo por {unitLabel} de cada versión a precios de hoy, y el cambio contra la versión anterior.</CardDescription>
          </CardHeader>
          <CardContent>
            {versions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay versiones.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm" aria-label="Historial de versiones">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr><th className="py-2 pr-3 font-medium">Versión</th><th className="pr-3 font-medium">Estado</th><th className="pr-3 text-right font-medium">Rinde</th><th className="pr-3 text-right font-medium">Ingredientes</th><th className="pr-3 text-right font-medium">Costo/{unitLabel}</th><th className="text-right font-medium">Cambio</th></tr>
                  </thead>
                  <tbody>
                    {versions.map((v, idx) => {
                      const cost = v.items.length ? costOf(v, current).unitCost : null;
                      const prev = versions.slice(idx + 1).find((p) => p.items.length);
                      const change = cost !== null && prev ? costChange(costOf(prev, current).unitCost, cost) : null;
                      return (
                        <tr key={v.id} className="border-t border-border">
                          <td className="py-2 pr-3 font-medium">v{v.version_no}</td>
                          <td className="pr-3"><Badge variant={v.status === "active" ? "success" : v.status === "draft" ? "warning" : "muted"}>{VERSION_STATUS_LABEL[v.status]}</Badge></td>
                          <td className="pr-3 text-right">{Number(v.yield_qty)}</td>
                          <td className="pr-3 text-right">{v.items.length}</td>
                          <td className="pr-3 text-right">{cost === null ? "—" : formatMoney(cost, cur)}</td>
                          <td className="whitespace-nowrap text-right text-muted-foreground">{change === null ? "—" : pct(change)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, hint, testId }: { label: string; value: string; hint?: string; testId?: string }) {
  return (
    <div className="rounded-xl border border-border bg-subtle p-3.5">
      <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
      <p className="text-xl font-extrabold tracking-tight" data-testid={testId}>{value}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
