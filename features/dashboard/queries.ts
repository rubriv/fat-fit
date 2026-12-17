import "server-only";
import { withCustomer } from "@/lib/domain/customers";
import { createClient } from "@/lib/supabase/server";

/** Real progress of the onboarding checklist, from the business's own data. */
export async function setupProgress(businessId: string) {
  const supabase = await createClient();
  const count = (table: "ingredients" | "suppliers" | "products" | "orders") =>
    supabase.from(table).select("id", { count: "exact", head: true }).eq("business_id", businessId);
  const [ing, sup, prod, recipes, purchases, orders] = await Promise.all([
    count("ingredients"),
    count("suppliers"),
    count("products"),
    supabase.from("recipe_versions").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("status", "active"),
    supabase.from("purchases").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("status", "received"),
    count("orders"),
  ]);
  return [
    { label: "Registrar tu negocio", done: true, href: "/settings" },
    { label: "Dar de alta ingredientes y proveedores", done: (ing.count ?? 0) > 0 && (sup.count ?? 0) > 0, href: "/ingredients" },
    { label: "Crear productos, presentaciones y recetas", done: (prod.count ?? 0) > 0 && (recipes.count ?? 0) > 0, href: "/products" },
    { label: "Registrar tu primera compra", done: (purchases.count ?? 0) > 0, href: "/purchases/new" },
    { label: "Capturar tu primer pedido", done: (orders.count ?? 0) > 0, href: "/orders" },
  ];
}

export async function upcomingOrders(businessId: string, untilIso: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, status, delivery_at, customer_name, customer:customers(name)")
    .eq("business_id", businessId)
    .in("status", ["pending", "produced"])
    .lt("delivery_at", untilIso)
    .order("delivery_at")
    .limit(8);
  return (data ?? []).map(withCustomer);
}
