"use client";

import { useState } from "react";
import { useFormAction } from "@/components/shared/use-form-action";
import { useFormToast } from "@/components/shared/form-toast";
import { FieldError, type FormState } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/**
 * Dialog that asks for a mandatory reason and runs a server action with it (field `reason`).
 * With `reasons`, the reason is picked from a select and the text box holds optional
 * details; both are joined into `reason` ("Motivo: detalles").
 */
export function ReasonDialog({
  action, trigger, title, description, submitLabel, reasons, destructive = false, children,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  trigger: string;
  title: string;
  description: string;
  submitLabel: string;
  reasons?: string[];
  destructive?: boolean;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(reasons?.[0] ?? "");
  const [details, setDetails] = useState("");
  const [state, form, pending] = useFormAction(action, { onSuccess: () => setOpen(false) });
  useFormToast(state);
  const combined = details.trim() ? `${choice}: ${details.trim()}` : choice;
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
          {reasons?.length ? (
            <>
              <input type="hidden" name="reason" value={combined} />
              <div className="space-y-2">
                <Label htmlFor="reason-choice">Motivo</Label>
                <NativeSelect id="reason-choice" value={choice} onChange={(e) => setChoice(e.target.value)}>
                  {reasons.map((r) => <option key={r} value={r}>{r}</option>)}
                </NativeSelect>
                <FieldError errors={state?.fieldErrors?.reason} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason-text">Detalles <span className="font-medium text-muted-foreground">· opcional</span></Label>
                <Textarea id="reason-text" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} />
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="reason-text">Motivo</Label>
              <Textarea id="reason-text" name="reason" rows={3} autoFocus />
              <FieldError errors={state?.fieldErrors?.reason} />
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Volver</Button></DialogClose>
            <SubmitButton pending={pending} className={destructive ? "bg-destructive hover:bg-destructive/90" : undefined}>{submitLabel}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
