import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

type SP = Promise<{ next?: string; error?: string }>;

export default function LoginPage({ searchParams }: { searchParams: SP }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Entrar</CardTitle>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<LoginForm />}>
          <LoginWithParams searchParams={searchParams} />
        </Suspense>
      </CardContent>
    </Card>
  );
}

async function LoginWithParams({ searchParams }: { searchParams: SP }) {
  const { next, error } = await searchParams;
  return (
    <>
      {error ? <p className="mb-4 text-sm text-destructive">El enlace no es válido o ya expiró. Intenta de nuevo.</p> : null}
      <LoginForm next={next} />
    </>
  );
}
