import "server-only";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ilikePattern, type ListParams } from "@/lib/list-params";

const BUCKET = "product-images";

async function signImages(paths: (string | null)[]) {
  const supabase = await createClient();
  const real = paths.filter((p): p is string => !!p);
  if (!real.length) return new Map<string, string>();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(real, 60 * 60);
  return new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl]));
}

export async function listProducts(businessId: string, p: ListParams) {
  const supabase = await createClient();
  let q = supabase
    .from("products")
    .select("id, name, image_path, is_active, unit_label, category:categories(name), variants:product_variants(id, name, price, is_active)", { count: "exact" })
    .eq("business_id", businessId)
    .order("name")
    .range(p.from, p.to);
  if (p.q) q = q.ilike("name", ilikePattern(p.q));
  if (p.status !== "all") q = q.eq("is_active", p.status === "active");
  const { data, count, error } = await q;
  if (error) throw new Error("No se pudieron cargar los productos");
  const urls = await signImages(data.map((r) => r.image_path));
  return { rows: data.map((r) => ({ ...r, image_url: r.image_path ? urls.get(r.image_path) ?? null : null })), total: count ?? 0 };
}

export async function getProduct(businessId: string, id: string) {
  const supabase = await createClient();
  const { data: product } = await supabase.from("products").select("*").eq("business_id", businessId).eq("id", id).maybeSingle();
  if (!product) notFound();
  const { data: variants } = await supabase
    .from("product_variants")
    .select("*, packaging:variant_packaging(id, quantity, ingredient:ingredients(id, name, base_unit))")
    .eq("product_id", id)
    .order("units_per_variant");
  const { data: costs } = await supabase.from("variant_costs").select("variant_id, packaging_cost").eq("product_id", id);
  const packCost = new Map((costs ?? []).map((c) => [c.variant_id, Number(c.packaging_cost ?? 0)]));
  const urls = await signImages([product.image_path]);
  return {
    product,
    imageUrl: product.image_path ? urls.get(product.image_path) ?? null : null,
    variants: (variants ?? []).map((v) => ({ ...v, packaging_cost: packCost.get(v.id) ?? 0 })),
  };
}
