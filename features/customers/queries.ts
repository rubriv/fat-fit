import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern, type ListParams } from "@/lib/list-params";

export async function listCustomers(businessId: string, p: ListParams) {
  const supabase = await createClient();
  let q = supabase
    .from("customers")
    .select("id, name, phone, email, is_active, fiscal:customer_fiscal_profiles(rfc, is_default, is_active)", { count: "exact" })
    .eq("business_id", businessId)
    .order("name")
    .range(p.from, p.to);
  if (p.q) {
    const pat = ilikePattern(p.q);
    q = q.or(`name.ilike.${pat},phone.ilike.${pat},email.ilike.${pat}`);
  }
  if (p.status !== "all") q = q.eq("is_active", p.status === "active");
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudieron cargar los clientes");
  return { rows: data, total: count ?? 0 };
}

export async function getCustomer(businessId: string, id: string) {
  const supabase = await createClient();
  const { data: customer } = await supabase.from("customers").select("*").eq("business_id", businessId).eq("id", id).maybeSingle();
  if (!customer) notFound();
  const { data: profiles } = await supabase
    .from("customer_fiscal_profiles")
    .select("*")
    .eq("customer_id", id)
    .order("is_default", { ascending: false })
    .order("created_at");
  return { customer, profiles: profiles ?? [] };
}
