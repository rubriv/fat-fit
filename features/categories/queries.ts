import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type CategoryKind = Database["public"]["Enums"]["category_kind"];

export async function listCategories(businessId: string, kind: CategoryKind, includeInactive = false) {
  const supabase = await createClient();
  let q = supabase.from("categories").select("id, name, is_active").eq("business_id", businessId).eq("kind", kind).order("name");
  if (!includeInactive) q = q.eq("is_active", true);
  const { data, error } = await q;
  if (error) throw new Error("No se pudieron cargar las categorías");
  return data;
}
