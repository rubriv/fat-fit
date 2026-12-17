"use client";

import { useState } from "react";
import { useFormAction } from "@/components/shared/use-form-action";
import { useFormToast } from "@/components/shared/form-toast";
import { FieldError, type FormState } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/** Dialog that asks for a mandatory reason and runs a server action with it (field `reason`). */
export function ReasonDialog({
  action, trigger, title, description, submitLabel, children,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  trigger: string;
  title: string;
  description: string;
  submitLabel: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [state, form, pending] = useFormAction(action, { onSuccess: () => setOpen(false) });
  useFormToast(state);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">{trigger}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <form {...form} className="grid gap-4" noValidate>
          {children}
          {Object.entries(state?.fieldErrors ?? {}).filter(([k]) => k !== "reason").map(([k, v]) => <FieldError key={k} errors={v} />)}
          <div className="space-y-1.5">
            <Label htmlFor="reason-text">Motivo</Label>
            <Textarea id="reason-text" name="reason" rows={2} autoFocus />
            <FieldError errors={state?.fieldErrors?.reason} />
          </div>
          <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
