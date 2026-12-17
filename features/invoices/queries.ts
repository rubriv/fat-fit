import "server-only";
import { withCustomer } from "@/lib/domain/customers";
import { createClient } from "@/lib/supabase/server";
import type { ListParams } from "@/lib/list-params";

export async function getOrderInvoice(orderId: string, customerId: string | null) {
  const supabase = await createClient();
  const [{ data: invoice }, { data: profiles }] = await Promise.all([
    supabase.from("order_invoices").select("*").eq("order_id", orderId).maybeSingle(),
    customerId
      ? supabase.from("customer_fiscal_profiles").select("id, rfc, legal_name, is_default").eq("customer_id", customerId).eq("is_active", true).order("is_default", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; rfc: string; legal_name: string; is_default: boolean }[] }),
  ]);
  const paths = [invoice?.xml_path, invoice?.pdf_path].filter((p): p is string => !!p);
  const { data: signed } = paths.length ? await supabase.storage.from("invoices").createSignedUrls(paths, 60 * 10) : { data: [] };
  const url = new Map((signed ?? []).filter((s) => s.path && s.signedUrl).map((s) => [s.path as string, s.signedUrl]));
  return {
    invoice,
    profiles: profiles ?? [],
    xmlUrl: invoice?.xml_path ? url.get(invoice.xml_path) ?? null : null,
    pdfUrl: invoice?.pdf_path ? url.get(invoice.pdf_path) ?? null : null,
  };
}

export async function listInvoices(businessId: string, p: ListParams, status: "pending" | "invoiced" | "cancelled" | "all") {
  const supabase = await createClient();
  let q = supabase
    .from("order_invoices")
    .select("order_id, status, invoice_date, cfdi_uuid, series, folio, xml_path, pdf_path, order:orders(order_number, status, customer_name, customer:customers(name)), profile:customer_fiscal_profiles(rfc)", { count: "exact" })
    .eq("business_id", businessId)
    .eq("invoice_required", true)
    .order("updated_at", { ascending: false })
    .range(p.from, p.to);
  if (status !== "all") q = q.eq("status", status);
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudieron cargar las facturas");
  const ids = (data ?? []).map((r) => r.order_id);
  const { data: totals } = ids.length ? await supabase.from("order_totals").select("order_id, total").in("order_id", ids) : { data: [] as { order_id: string | null; total: number | null }[] };
  const totalOf = new Map((totals ?? []).map((t) => [t.order_id, Number(t.total ?? 0)]));
  return { rows: (data ?? []).map((r) => ({ ...r, order: r.order ? withCustomer(r.order) : r.order, total: totalOf.get(r.order_id) ?? 0 })), total: count ?? 0 };
}
