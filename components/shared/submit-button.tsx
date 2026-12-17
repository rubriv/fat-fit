"use client";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({ children, pendingText, className, pending: pendingProp }: { children: React.ReactNode; pendingText?: string; className?: string; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending} className={className} size="lg">
      {pending ? <Loader2 className="animate-spin" /> : null}
      {pending ? (pendingText ?? "Guardando…") : children}
    </Button>
  );
}
