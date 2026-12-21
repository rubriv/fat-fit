"use client";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({ children, pendingText, className, pending: pendingProp, variant }: { children: React.ReactNode; pendingText?: string; className?: string; pending?: boolean; variant?: "default" | "outline" | "destructive" }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending} className={className} size="lg" variant={variant}>
      {pending ? <Loader2 className="animate-spin" /> : null}
      {pending ? (pendingText ?? "Guardando…") : children}
    </Button>
  );
}
