export type FormState = { ok: boolean; message?: string; fieldErrors?: Record<string, string[] | undefined> } | null;

export function FormMessage({ state }: { state: FormState }) {
  if (!state?.message) return null;
  return (
    <p role="status" className={state.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"}>
      {state.message}
    </p>
  );
}

export function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="text-xs text-destructive">{errors[0]}</p>;
}
