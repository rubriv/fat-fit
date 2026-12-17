"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireTenant } from "@/lib/tenant";
import { toUserMessage } from "@/lib/errors";
import { formToObject, invalid } from "@/lib/action-result";
import { areCompatible } from "@/lib/domain/units";
import type { FormState } from "@/components/shared/form-message";
import { ADJUSTMENT_TYPES, adjustmentSchema } from "./schemas";

export async function recordAdjustment(ingredientId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { business } = await requireTenant();
  const parsed = adjustmentSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  const supabase = await createClient();
  const { data: ing } = await supabase.from("ingredients").select("base_unit").eq("id", ingredientId).eq("business_id", business.id).maybeSingle();
  if (!ing) return { ok: false, message: "Ingrediente no encontrado." };
  if (!areCompatible(d.unit, ing.base_unit)) return { ok: false, fieldErrors: { unit: ["La unidad no es compatible con la del ingrediente"] } };
  const incoming = ADJUSTMENT_TYPES.find((t) => t.value === d.type)?.direction === "in";
  const { error } = await supabase.schema("app").rpc("record_inventory_adjustment", {
    p_ingredient: ingredientId,
    p_type: d.type,
    p_qty: d.quantity,
    p_unit: d.unit,
    p_reason: d.reason,
    ...(!incoming && d.lot_id ? { p_lot: d.lot_id } : {}),
    ...(incoming && d.expires_on ? { p_expires: d.expires_on } : {}),
    ...(incoming && d.unit_cost !== null ? { p_unit_cost: d.unit_cost } : {}),
  });
  if (error) {
    if (error.hint === "INSUFFICIENT_STOCK") return { ok: false, fieldErrors: { quantity: ["No hay tanto en inventario"] }, message: toUserMessage(error) };
    return { ok: false, message: toUserMessage(error, "No se pudo registrar el movimiento.") };
  }
  revalidatePath(`/inventory/${ingredientId}`);
  revalidatePath("/inventory");
  return { ok: true, message: "Movimiento registrado." };
}
