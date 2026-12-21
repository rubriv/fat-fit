"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import { zonedInputToIso } from "@/lib/domain/dates";
import { exactCustomer } from "@/lib/domain/customers";
import { ilikePattern } from "@/lib/list-params";
import type { TablesInsert } from "@/types/database";
import type { FormState } from "@/components/shared/form-message";
import { cancelOrderSchema, newOrderItemsSchema, orderHeaderSchema, orderItemSchema, orderLateHeaderSchema } from "./schemas";

const uuid = z.uuid();

function orderError(error: { code?: string; message?: string; hint?: string | null } | null, fallback: string) {
  if (error?.message?.includes("use the order edit flow") || error?.message?.includes("can no longer change")) return "El pedido ya se produjo; esto ya no se puede cambiar.";
  if (error?.message?.includes("no items")) return "Agrega al menos un producto al pedido.";
  if (error?.message?.includes("Delivered orders cannot be cancelled")) return "Un pedido entregado no se puede cancelar.";
  if (error?.message?.includes("Only produced orders can be delivered")) return "Primero marca el pedido como producido.";
  return toUserMessage(error, fallback);
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** A typed name that is exactly a registered customer's name gets linked to that customer. */
async function resolveCustomer(supabase: Supabase, businessId: string, d: { customer_id: string | null; customer_name: string | null }) {
  if (d.customer_id) return { customer_id: d.customer_id, customer_name: null };
  const name = d.customer_name ?? "";
  const { data } = await supabase.from("customers").select("id, name").eq("business_id", businessId).eq("is_active", true).ilike("name", ilikePattern(name)).limit(20);
  const hit = exactCustomer(data ?? [], name);
  return hit ? { customer_id: hit.id, customer_name: null } : { customer_id: null, customer_name: name };
}

function refresh(id: string) {
  revalidatePath(`/orders/${id}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
}

export async function createOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const raw = formToObject(formData);
  const header = orderHeaderSchema.safeParse(raw);
  const lines = newOrderItemsSchema.safeParse(raw.items);
  if (!header.success || !lines.success) {
    const fieldErrors = {
      ...(header.success ? {} : invalid(header.error)?.fieldErrors),
      ...(lines.success ? {} : { items: [lines.error.issues[0]?.message ?? "Revisa los productos"] }),
    };
    return { ok: false, message: "Revisa los campos marcados.", fieldErrors };
  }
  const d = header.data;
  const items = lines.data;
  const supabase = await createClient();

  // Check every line before creating anything: an order is never left half-captured.
  const variantIds = [...new Set(items.map((i) => i.variant_id))];
  const { data: variants } = await supabase
    .from("product_variants")
    .select("id, product:products!inner(is_active)")
    .eq("business_id", business.id)
    .eq("is_active", true)
    .eq("product.is_active", true)
    .in("id", variantIds);
  if ((variants ?? []).length !== variantIds.length) {
    return { ok: false, fieldErrors: { items: ["Un producto ya no está disponible. Quítalo y vuelve a agregarlo."] } };
  }

  const customer = await resolveCustomer(supabase, business.id, d);
  const { data, error } = await supabase
    .from("orders")
    // order_number is assigned by a trigger (and clients may not write it)
    .insert({ business_id: business.id, ...customer, discount: d.discount, notes: d.notes, delivery_at: d.delivery_at ? zonedInputToIso(d.delivery_at, business.timezone) : null } as TablesInsert<"orders">)
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: orderError(error, "No se pudo crear el pedido.") };

  // One insert for all lines: they go in together or not at all.
  // product_id and units_per_variant are copied from the variant by a trigger.
  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(items.map((i) => ({ ...i, order_id: data.id, business_id: business.id })) as TablesInsert<"order_items">[]);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  redirect(itemsError ? `/orders/${data.id}?productos=pendientes` : `/orders/${data.id}`);
}

export async function updateOrder(id: string, late: boolean, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = (late ? orderLateHeaderSchema : orderHeaderSchema).safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data as { delivery_at: string | null; notes: string | null; customer_id?: string | null; customer_name?: string | null; discount?: number };
  const supabase = await createClient();
  const customer = late ? {} : await resolveCustomer(supabase, business.id, { customer_id: d.customer_id ?? null, customer_name: d.customer_name ?? null });
  const patch = { ...d, ...customer, delivery_at: d.delivery_at ? zonedInputToIso(d.delivery_at, business.timezone) : null };
  const { data, error } = await supabase.from("orders").update(patch).eq("id", id).eq("business_id", business.id).select("id");
  if (error || !data?.length) return { ok: false, message: orderError(error, "No se pudo guardar el pedido.") };
  refresh(id);
  return { ok: true, message: "Pedido guardado." };
}

export async function addOrderItem(orderId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = orderItemSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  // product_id and units_per_variant are copied from the variant by a trigger
  const { error } = await supabase.from("order_items").insert({ ...parsed.data, order_id: orderId, business_id: business.id } as TablesInsert<"order_items">);
  if (error) return { ok: false, message: orderError(error, "No se pudo agregar.") };
  refresh(orderId);
  return { ok: true, message: "Agregado al pedido." };
}

export async function removeOrderItem(orderId: string, itemId: string): Promise<FormState> {
  const { business } = await requireTenant();
  if (!uuid.safeParse(itemId).success) return { ok: false, message: "Partida no válida." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("order_items").delete().eq("id", itemId).eq("business_id", business.id).select("id");
  if (error || !data?.length) return { ok: false, message: orderError(error, "No se pudo quitar.") };
  refresh(orderId);
  return { ok: true, message: "Quitado del pedido." };
}

export async function produceOrder(orderId: string, useStock: boolean, allowNegative = false): Promise<FormState> {
  await requireTenant();
  const supabase = await createClient();
  // allowNegative is only honored by the database for owners/admins of a business
  // with "Permitir inventario negativo" on; otherwise it refuses as before.
  const { error } = await supabase.schema("app").rpc("produce_order", { p_order: orderId, p_use_stock: useStock, p_allow_negative: allowNegative });
  if (error) return { ok: false, message: orderError(error, "No se pudo producir el pedido.") };
  refresh(orderId);
  revalidatePath("/production");
  revalidatePath("/inventory");
  return { ok: true, message: allowNegative ? "Pedido producido. Algunos insumos quedaron en negativo." : "Pedido producido. El inventario se descontó." };
}

export async function deliverOrder(orderId: string): Promise<FormState> {
  await requireTenant();
  const supabase = await createClient();
  const { error } = await supabase.schema("app").rpc("deliver_order", { p_order: orderId });
  if (error) return { ok: false, message: orderError(error, "No se pudo marcar como entregado.") };
  refresh(orderId);
  return { ok: true, message: "Pedido entregado." };
}

export async function cancelOrder(orderId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireTenant();
  const parsed = cancelOrderSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.schema("app").rpc("cancel_order", {
    p_order: orderId,
    p_reason: d.reason,
    ...(d.return_ingredients !== null ? { p_return_ingredients: d.return_ingredients } : {}),
    ...(d.return_finished_goods !== null ? { p_return_finished_goods: d.return_finished_goods } : {}),
  });
  if (error?.hint === "DECISION_REQUIRED_INGREDIENTS") return { ok: false, fieldErrors: { return_ingredients: ["Elige qué hacer con los ingredientes"] } };
  if (error?.hint === "DECISION_REQUIRED_FINISHED_GOODS") return { ok: false, fieldErrors: { return_finished_goods: ["Elige qué hacer con las piezas"] } };
  if (error) return { ok: false, message: orderError(error, "No se pudo cancelar el pedido.") };
  refresh(orderId);
  revalidatePath("/inventory");
  revalidatePath("/production");
  return { ok: true, message: "Pedido cancelado." };
}
