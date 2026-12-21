import type { Metadata } from "next";
import Link from "next/link";
import { CookingPot } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { BATCHES_PAGE, getProductionOverview, previewProduction } from "@/features/production/queries";
import { ConfirmBatchForm } from "@/features/production/production-forms";
import { formatMoney } from "@/lib/domain/money";
import { formatDate } from "@/lib/domain/dates";
import { formatQty } from "@/lib/domain/units";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Producción" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ProductionPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const pageNum = Number.parseInt(one(sp.page) ?? "1", 10);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1;
  const { business } = await requireTenant();
  const { stock, batches, totalBatches, products } = await getProductionOverview(business.id, page);
  const productId = one(sp.product) ?? "";
  const product = products.find((p) => p.id === productId);
  const qtyRaw = one(sp.qty) ?? "";
  const qty = Number(qtyRaw.replace(",", "."));
  const validQty = product && Number.isFinite(qty) && qty > 0 ? Math.round(qty * 10_000) / 10_000 : null;
  const preview = product && validQty ? await previewProduction(product.id, validQty) : [];
  const short = preview.filter((r) => r.shortage > 0);
  const pages = Math.max(1, Math.ceil(totalBatches / BATCHES_PAGE));
  const cur = business.currency;

  return (
    <>
      <PageHeader title="Producción" description="Produce por adelantado para tener piezas listas. Los pedidos usan primero estas piezas y solo producen lo que falta." />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Nueva tanda</CardTitle>
            <CardDescription>Revisa primero si te alcanzan los ingredientes.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {products.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ningún producto tiene receta activa. <Link className="underline" href="/products">Crea una receta</Link> para poder producir.</p>
            ) : (
              <form method="get" className="flex flex-wrap items-end gap-2" aria-label="Revisar producción">
                <div className="min-w-48 flex-1 space-y-1.5">
                  <Label htmlFor="product">Producto</Label>
                  <NativeSelect id="product" name="product" defaultValue={productId}>
                    <option value="">Elige…</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} (rinde {p.yield_qty})</option>)}
                  </NativeSelect>
                </div>
                <div className="w-32 space-y-1.5">
                  <Label htmlFor="qty">Piezas</Label>
                  <Input id="qty" name="qty" inputMode="decimal" defaultValue={qtyRaw || (product ? String(product.yield_qty) : "")} />
                </div>
                <Button type="submit" variant="outline">Revisar</Button>
              </form>
            )}
            {productId && qtyRaw && !validQty ? <p className="text-sm text-destructive">Elige un producto y una cantidad mayor a 0.</p> : null}
            {product && validQty ? (
              <div className="space-y-4">
                <table className="w-full text-sm" aria-label="Ingredientes para la tanda">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr><th className="py-2 pr-3 font-medium">Ingrediente</th><th className="pr-3 text-right font-medium">Necesitas</th><th className="pr-3 text-right font-medium">Tienes</th><th className="text-right font-medium">Falta</th></tr>
                  </thead>
                  <tbody>
                    {preview.map((r) => (
                      <tr key={r.ingredient_id} className="border-t border-border">
                        <td className="py-2 pr-3">{r.name}</td>
                        <td className="pr-3 text-right whitespace-nowrap">{formatQty(r.required, r.unit)}</td>
                        <td className="pr-3 text-right whitespace-nowrap">{formatQty(r.available, r.unit)}</td>
                        <td className={`text-right whitespace-nowrap ${r.shortage > 0 ? "font-medium text-destructive" : "text-success"}`}>{r.shortage > 0 ? formatQty(r.shortage, r.unit) : "OK"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {short.length ? (
                  <p className="rounded-xl bg-destructive-soft p-3 text-sm text-destructive">
                    No alcanza: {short.map((r) => r.name).join(", ")}. <Link className="underline" href="/purchases/new">Registra una compra</Link> o ajusta la cantidad.
                  </p>
                ) : (
                  <ConfirmBatchForm productId={product.id} qty={validQty} unitLabel={product.unit_label} />
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Piezas listas</CardTitle>
            <CardDescription>Inventario de producto terminado.</CardDescription>
          </CardHeader>
          <CardContent>
            {stock.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay piezas producidas por adelantado.</p>
            ) : (
              <ul className="divide-y divide-border" aria-label="Piezas listas">
                {stock.map((s) => (
                  <li key={s.product_id} className="flex justify-between py-2 text-sm">
                    <span>{s.name}</span>
                    <span className="font-semibold">{s.quantity.toLocaleString("es-MX")}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <h2 className="mb-3 mt-8 font-display text-xl font-semibold">Tandas</h2>
      {batches.length === 0 ? (
        <EmptyState icon={CookingPot} title="Aún no hay tandas" description="Cuando produzcas por adelantado o para un pedido, aparecerán aquí con su costo real." />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {batches.map((b) => (
            <Link key={b.id} href={`/production/${b.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-accent/50">
              <div className="min-w-0">
                <p className="truncate font-medium">#{b.batch_number} · {b.product?.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(b.produced_at)} · {b.mode === "advance" ? "Por adelantado" : "Para pedido"} · {Number(b.produced_qty)} {b.product?.unit_label}s
                  {Number(b.waste_qty) > 0 ? ` · merma ${Number(b.waste_qty)}` : ""}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{formatMoney(Number(b.ingredient_cost), cur)}</p>
                {b.status === "voided" ? <Badge variant="muted">Anulada</Badge> : <p className="text-xs text-muted-foreground">{formatMoney(Number(b.unit_cost), cur)} c/u</p>}
              </div>
            </Link>
          ))}
        </Card>
      )}
      {pages > 1 ? (
        <div className="mt-3 flex items-center justify-between text-sm">
          {page > 1 ? <Link className="underline" href={`/production?page=${page - 1}`}>Más recientes</Link> : <span />}
          <span className="text-muted-foreground">Página {page} de {pages}</span>
          {page < pages ? <Link className="underline" href={`/production?page=${page + 1}`}>Anteriores</Link> : <span />}
        </div>
      ) : null}
    </>
  );
}
