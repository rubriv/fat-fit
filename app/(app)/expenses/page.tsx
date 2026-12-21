import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import type { SearchParams } from "@/lib/page-props";
import { listCategories } from "@/features/categories/queries";
import { listExpenses } from "@/features/expenses/queries";
import { parseMonth } from "@/features/expenses/schemas";
import { ExpenseActions, ExpenseForm } from "@/features/expenses/expense-forms";
import { PAYMENT_METHOD_LABEL } from "@/features/payments/schemas";
import { formatMoney } from "@/lib/domain/money";
import { formatDate, todayIn } from "@/lib/domain/dates";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AutoSubmitForm } from "@/components/shared/auto-submit-form";
import { PendingResults } from "@/components/shared/list-transition";

export const metadata: Metadata = { title: "Gastos" };

export default async function ExpensesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { business } = await requireTenant();
  const today = todayIn(business.timezone);
  const month = parseMonth(sp.month, today.slice(0, 7));
  const [{ rows, total, byCategory }, categories] = await Promise.all([listExpenses(business.id, month), listCategories(business.id, "expense")]);
  const cur = business.currency;

  return (
    <>
      <PageHeader title="Gastos" description="Gastos del negocio que no son compras de ingredientes: gas, luz, renta, publicidad…" />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <div className="space-y-3">
          <AutoSubmitForm className="flex flex-wrap items-center gap-3" role="search">
            <div className="w-48">
              <Input type="month" name="month" defaultValue={month} aria-label="Mes" />
            </div>
            <p className="ml-auto text-sm text-muted-foreground">Total del mes: <strong data-testid="expenses-total">{formatMoney(total, cur)}</strong></p>
          </AutoSubmitForm>
          <PendingResults>
          {rows.length === 0 ? (
            <EmptyState icon={Receipt} title="Sin gastos este mes" description="Registra tus gastos para ver tu utilidad real en Reportes." />
          ) : (
            <Card className="divide-y divide-border overflow-hidden" aria-label="Gastos del mes">
              {rows.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className={`font-medium ${e.voided_at ? "text-muted-foreground line-through" : ""}`}>{e.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(e.expense_date)} · {e.category?.name} · {PAYMENT_METHOD_LABEL[e.payment_method]}
                      {e.receiptUrl ? <> · <a className="underline" href={e.receiptUrl} target="_blank" rel="noreferrer">comprobante</a></> : null}
                      {e.voided_at ? ` · anulado: ${e.void_reason}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{formatMoney(Number(e.amount), cur)}</p>
                    {e.voided_at ? <Badge variant="muted">Anulado</Badge> : <ExpenseActions expenseId={e.id} businessId={business.id} hasReceipt={!!e.receipt_path} />}
                  </div>
                </div>
              ))}
            </Card>
          )}
          </PendingResults>
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Registrar gasto</CardTitle></CardHeader>
            <CardContent>
              {categories.length === 0 ? (
                <p className="text-sm text-muted-foreground">Primero crea categorías de gastos en <Link className="underline" href="/settings/categories">Ajustes › Categorías</Link>.</p>
              ) : (
                <ExpenseForm categories={categories.filter((c) => c.is_active)} today={today} />
              )}
            </CardContent>
          </Card>
          {byCategory.length ? (
            <Card>
              <CardHeader><CardTitle>Por categoría</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm">
                  {byCategory.map(([name, amount]) => (
                    <li key={name} className="flex justify-between"><span>{name}</span><span>{formatMoney(amount, cur)}</span></li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
