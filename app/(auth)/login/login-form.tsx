"use client";

import { useFormAction } from "@/components/shared/use-form-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError, FormMessage } from "@/components/shared/form-message";
import { signIn } from "../actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, form, pending] = useFormAction(signIn);
  return (
    <form {...form} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="space-y-2">
        <Label htmlFor="email">Correo</Label>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
        <FieldError errors={state?.fieldErrors?.email} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
        <FieldError errors={state?.fieldErrors?.password} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-full" pendingText="Entrando…">Entrar</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">¿No tienes cuenta? Pídele acceso al administrador del negocio.</p>
    </form>
  );
}
