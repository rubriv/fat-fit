"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import { isTenantPath } from "@/lib/storage-paths";
import type { FormState } from "@/components/shared/form-message";
import { invoiceSchema } from "./schemas";

function refresh(orderId: string) {
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/invoices");
}

export async function saveInvoice(orderId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = invoiceSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("id").eq("id", orderId).eq("business_id", business.id).maybeSingle();
  if (!order) return { ok: false, message: "Pedido no encontrado." };
  const { error } = await supabase.from("order_invoices").upsert({ ...parsed.data, order_id: orderId, business_id: business.id }, { onConflict: "order_id" });
  if (error?.code === "23505") return { ok: false, fieldErrors: { cfdi_uuid: ["Ese folio fiscal ya está en otro pedido"] } };
  if (error) return { ok: false, message: toUserMessage(error, "No se pudo guardar la factura.") };
  refresh(orderId);
  return { ok: true, message: "Factura guardada." };
}

export async function attachInvoiceFile(orderId: string, kind: "xml" | "pdf", path: string): Promise<FormState> {
  const { business } = await requireTenant();
  if (!isTenantPath(path, business.id, "orders", orderId, [kind])) return { ok: false, message: "Archivo no válido." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("order_invoices")
    .update(kind === "xml" ? { xml_path: path } : { pdf_path: path })
    .eq("order_id", orderId)
    .eq("business_id", business.id)
    .select("order_id");
  if (error || !data?.length) return { ok: false, message: toUserMessage(error, "Primero guarda los datos de la factura.") };
  refresh(orderId);
  return { ok: true, message: kind === "xml" ? "XML adjuntado." : "PDF adjuntado." };
}
