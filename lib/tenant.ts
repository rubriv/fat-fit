import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Business, MemberRole } from "@/types/database";

export const BUSINESS_COOKIE = "fatfit_business";

export type TenantContext = {
  userId: string;
  email: string | undefined;
  business: Business;
  role: MemberRole;
  businesses: { id: string; name: string }[];
};

/** Signed-in user or redirect to /login. */
export const requireUser = cache(async () => {
  await io(); // session validation reads the clock (token expiry): keep it out of the static shell
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
});

/**
 * Resolves the business the user is working on. The cookie is only a
 * preference: membership is always re-checked, and RLS enforces it anyway.
 */
export const requireTenant = cache(async (): Promise<TenantContext> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("business_members")
    .select("role, business:businesses(*)")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true });
  if (error) throw new Error("No se pudieron cargar tus negocios");

  const rows = (data ?? []).filter((r): r is typeof r & { business: Business } => r.business !== null);
  if (rows.length === 0) redirect("/onboarding");

  const preferred = (await cookies()).get(BUSINESS_COOKIE)?.value;
  const current = rows.find((r) => r.business.id === preferred) ?? rows[0];

  return {
    userId: user.id,
    email: user.email,
    business: current.business,
    role: current.role,
    businesses: rows.map((r) => ({ id: r.business.id, name: r.business.name })),
  };
});

export function canManageBusiness(role: MemberRole): boolean {
  return role === "owner" || role === "admin";
}
