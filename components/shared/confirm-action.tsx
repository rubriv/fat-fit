"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/components/shared/form-message";

/** Button + confirmation dialog that runs a server action and toasts the result. */
export function ConfirmAction({
  action, title, description, confirmLabel, triggerLabel, variant = "outline", destructive = false, size = "default",
}: {
  action: () => Promise<FormState>;
  title: string;
  description: string;
  confirmLabel: string;
  triggerLabel: React.ReactNode;
  variant?: "outline" | "ghost" | "default" | "destructive";
  destructive?: boolean;
  size?: "default" | "sm";
}) {
  const [pending, start] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={variant} size={size} disabled={pending}>{triggerLabel}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className={destructive ? "bg-destructive hover:bg-destructive/90" : undefined}
            onClick={() =>
              start(async () => {
                const res = await action();
                if (res?.message) (res.ok ? toast.success : toast.error)(res.message);
              })
            }
          >
            {confirmLabel}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
