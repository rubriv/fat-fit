import { NextResponse, type NextRequest } from "next/server";
import { requireTenant } from "@/lib/tenant";
import { deliveredSales, expensesIn, paymentsIn } from "@/features/reports/queries";
import { parsePeriod } from "@/features/reports/period";
import { todayIn } from "@/lib/domain/dates";
import { toCsv } from "@/lib/domain/reports";

const METHOD = { cash: "Efectivo", transfer: "Transferencia" } as const;

export async function GET(request: NextRequest) {
  const { business } = await requireTenant();
  const sp = Object.fromEntries(request.nextUrl.searchParams.entries());
  const period = parsePeriod(sp, todayIn(business.timezone));
  const tz = business.timezone;
  const local = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: tz, dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
  let csv: string;
  switch (sp.kind) {
    case "sales": {
      const s = await deliveredSales(business.id, period, tz);
      csv = toCsv(
        ["pedido", "entregado", "cliente", "total", "costo", "utilidad"],
        s.orders.map((o) => [o.order_number, o.delivered_at ? local(o.delivered_at) : "", o.customer?.name ?? "Sin cliente", o.total, o.cost, Math.round((o.total - o.cost) * 100) / 100]),
      );
      break;
    }
    case "payments": {
      const p = await paymentsIn(business.id, period, tz);
      csv = toCsv(["fecha", "pedido", "cliente", "forma", "referencia", "monto"], p.rows.map((r) => [local(r.paid_at), r.order?.order_number, r.order?.customer?.name ?? "Sin cliente", METHOD[r.method], r.reference, Number(r.amount)]));
      break;
    }
    case "expenses": {
      const e = await expensesIn(business.id, period);
      csv = toCsv(["fecha", "categoria", "descripcion", "forma", "monto"], e.rows.map((r) => [r.expense_date, r.category?.name, r.description, METHOD[r.payment_method], Number(r.amount)]));
      break;
    }
    default:
      return NextResponse.json({ error: "kind must be sales, payments or expenses" }, { status: 400 });
  }
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fatfit-${sp.kind}-${period.from}-${period.to}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
