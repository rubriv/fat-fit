"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError, FormMessage } from "@/components/shared/form-message";
import { signUp } from "../actions";

export function SignupForm() {
  const [state, submit, pending] = useFormAction(signUp);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="fullName">Tu nombre</Label>
        <Input id="fullName" name="fullName" autoComplete="name" required />
        <FieldError errors={state?.fieldErrors?.fullName} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Correo</Label>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
        <FieldError errors={state?.fieldErrors?.email} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <FieldError errors={state?.fieldErrors?.password} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-full" pendingText="Creando…">Crear cuenta</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">Entrar</Link>
      </p>
    </form>
  );
}
