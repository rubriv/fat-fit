"use client";

import { useState } from "react";
import { useFormAction } from "@/components/shared/use-form-action";
import { useFormToast } from "@/components/shared/form-toast";
import { FieldError } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { FileUpload } from "@/components/shared/file-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { attachInvoiceFile, saveInvoice } from "./actions";

type Invoice = {
  invoice_required: boolean; status: string; fiscal_profile_id: string | null; invoice_date: string | null;
  cfdi_uuid: string | null; series: string | null; folio: string | null; notes: string | null;
} | null;

export function InvoiceForm({ orderId, invoice, profiles, customerHref }: { orderId: string; invoice: Invoice; profiles: { id: string; rfc: string; legal_name: string }[]; customerHref: string | null }) {
  const [required, setRequired] = useState(invoice?.invoice_required ?? false);
  const [state, form, pending] = useFormAction(saveInvoice.bind(null, orderId));
  useFormToast(state);
  return (
    <form {...form} className="grid gap-3" noValidate aria-label="Factura">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="invoice_required" className="size-4" checked={required} onChange={(e) => setRequired(e.target.checked)} />
        El cliente pidió factura
      </label>
      {required ? (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="inv-status">Estado</Label>
            <NativeSelect id="inv-status" name="status" defaultValue={invoice?.status && invoice.status !== "not_requested" ? invoice.status : "pending"}>
              <option value="pending">Por facturar</option>
              <option value="invoiced">Facturado</option>
              <option value="cancelled">Factura cancelada</option>
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-profile">Datos fiscales</Label>
            {profiles.length ? (
              <NativeSelect id="inv-profile" name="fiscal_profile_id" defaultValue={invoice?.fiscal_profile_id ?? profiles[0]?.id ?? ""}>
                {profiles.map((p) => <option key={p.id} value={p.id}>{p.rfc} · {p.legal_name}</option>)}
              </NativeSelect>
            ) : (
              <p className="text-xs text-muted-foreground">
                {customerHref ? <>El cliente no tiene datos fiscales. <a className="underline" href={customerHref}>Agrégalos</a>.</> : "Asigna un cliente al pedido para elegir sus datos fiscales."}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="inv-date">Fecha</Label>
              <Input id="inv-date" name="invoice_date" type="date" defaultValue={invoice?.invoice_date ?? ""} />
              <FieldError errors={state?.fieldErrors?.invoice_date} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-folio">Serie y folio</Label>
              <div className="flex gap-1">
                <Input name="series" aria-label="Serie" defaultValue={invoice?.series ?? ""} placeholder="A" className="w-14" />
                <Input id="inv-folio" name="folio" defaultValue={invoice?.folio ?? ""} placeholder="123" />
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-uuid">Folio fiscal (UUID)</Label>
            <Input id="inv-uuid" name="cfdi_uuid" defaultValue={invoice?.cfdi_uuid ?? ""} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
            <FieldError errors={state?.fieldErrors?.cfdi_uuid} />
          </div>
        </>
      ) : null}
      <div><SubmitButton pending={pending} variant="outline">Guardar factura</SubmitButton></div>
    </form>
  );
}

export function InvoiceFiles({ orderId, businessId, xmlUrl, pdfUrl }: { orderId: string; businessId: string; xmlUrl: string | null; pdfUrl: string | null }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-sm">
      {pdfUrl ? <a className="underline" href={pdfUrl} target="_blank" rel="noreferrer">Ver PDF</a> : null}
      {xmlUrl ? <a className="underline" href={xmlUrl} target="_blank" rel="noreferrer">Ver XML</a> : null}
      <FileUpload bucket="invoices" businessId={businessId} entity="orders" ownerId={orderId} accept={["application/pdf"]} label={pdfUrl ? "Cambiar PDF" : "Adjuntar PDF"} onUploaded={(p) => attachInvoiceFile(orderId, "pdf", p)} />
      <FileUpload bucket="invoices" businessId={businessId} entity="orders" ownerId={orderId} accept={["application/xml", "text/xml"]} label={xmlUrl ? "Cambiar XML" : "Adjuntar XML"} onUploaded={(p) => attachInvoiceFile(orderId, "xml", p)} />
    </div>
  );
}
