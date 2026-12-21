"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import type { Tables } from "@/types/database";
import { useFormAction } from "@/components/shared/use-form-action";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { SubmitButton } from "@/components/shared/submit-button";
import { FieldError } from "@/components/shared/form-message";
import { CheckboxCard } from "@/components/shared/checkbox-card";
import { useFormToast } from "@/components/shared/form-toast";
import { CFDI_USES, TAX_REGIMES } from "@/lib/domain/sat";
import { saveFiscalProfile } from "./actions";

export function FiscalProfileDialog({ customerId, profile, isFirst }: { customerId: string; profile?: Tables<"customer_fiscal_profiles">; isFirst?: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, form, pending] = useFormAction(saveFiscalProfile.bind(null, customerId, profile?.id ?? null), { onSuccess: () => setOpen(false) });
  useFormToast(state);
  const e = state?.fieldErrors;
  const p = profile ? "fp-" + profile.id.slice(0, 8) : "fp-new";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {profile ? <Button size="sm" variant="ghost" aria-label="Editar datos fiscales"><Pencil /></Button> : <Button size="sm"><Plus /> Agregar datos fiscales</Button>}
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{profile ? "Editar datos fiscales" : "Datos fiscales"}</DialogTitle>
        <DialogDescription>Tal como aparecen en la Constancia de Situación Fiscal del cliente.</DialogDescription>
        <form {...form} className="grid gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`${p}-rfc`}>RFC</Label>
              <Input id={`${p}-rfc`} name="rfc" defaultValue={profile?.rfc} autoCapitalize="characters" maxLength={13} />
              <FieldError errors={e?.rfc} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${p}-cp`}>Código postal fiscal</Label>
              <Input id={`${p}-cp`} name="fiscal_postal_code" defaultValue={profile?.fiscal_postal_code} inputMode="numeric" maxLength={5} />
              <FieldError errors={e?.fiscal_postal_code} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${p}-legal`}>Razón social</Label>
            <Input id={`${p}-legal`} name="legal_name" defaultValue={profile?.legal_name} autoCapitalize="characters" />
            <FieldError errors={e?.legal_name} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${p}-regime`}>Régimen fiscal</Label>
            <NativeSelect id={`${p}-regime`} name="tax_regime" defaultValue={profile?.tax_regime ?? ""}>
              <option value="">Elige…</option>
              {TAX_REGIMES.map(([c, l]) => <option key={c} value={c}>{c} · {l}</option>)}
            </NativeSelect>
            <FieldError errors={e?.tax_regime} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${p}-use`}>Uso de CFDI</Label>
            <NativeSelect id={`${p}-use`} name="cfdi_use" defaultValue={profile?.cfdi_use ?? "G03"}>
              {CFDI_USES.map(([c, l]) => <option key={c} value={c}>{c} · {l}</option>)}
            </NativeSelect>
            <FieldError errors={e?.cfdi_use} />
          </div>
          <CheckboxCard name="is_default" defaultChecked={profile?.is_default ?? Boolean(isFirst)} title="Usar por defecto" description="Se propone al marcar que un pedido requiere factura." />
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
            <SubmitButton pending={pending}>Guardar</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
