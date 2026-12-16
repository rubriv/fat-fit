import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/tenant";
import { CreateBusinessForm } from "./create-business-form";

export const metadata: Metadata = { title: "Tu negocio" };

async function RedirectIfHasBusiness() {
  const user = await requireUser();
  const supabase = await createClient();
  const { count } = await supabase
    .from("business_members")
    .select("business_id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if ((count ?? 0) > 0) redirect("/dashboard");
  return null;
}

export default function OnboardingPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-caramel/15 text-primary">
            <Store className="size-6" />
          </div>
          <CardTitle>Registra tu negocio</CardTitle>
          <CardDescription>Todo lo que captures quedará guardado dentro de este negocio.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={null}>
            <RedirectIfHasBusiness />
          </Suspense>
          <CreateBusinessForm />
        </CardContent>
      </Card>
    </main>
  );
}
