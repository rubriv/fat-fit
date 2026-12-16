"use client";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({ children, pendingText, className }: { children: React.ReactNode; pendingText?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className={className} size="lg">
      {pending ? <Loader2 className="animate-spin" /> : null}
      {pending ? (pendingText ?? "Guardando…") : children}
    </Button>
  );
}
