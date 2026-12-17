import { z } from "zod";
import { checkbox, optionalText, optionalUuid } from "@/lib/zod-helpers";

export const INVOICE_STATUS_LABEL = { not_requested: "No requiere", pending: "Por facturar", invoiced: "Facturado", cancelled: "Factura cancelada" } as const;
export const INVOICE_STATUS_VARIANT = { not_requested: "muted", pending: "warning", invoiced: "success", cancelled: "danger" } as const;

const optionalDate = z.preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida").optional()).transform((v) => v ?? null);
const optionalCfdiUuid = z
  .preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().toLowerCase().pipe(z.guid("Folio fiscal (UUID) no válido")).optional())
  .transform((v) => v ?? null);

export const invoiceSchema = z
  .object({
    invoice_required: checkbox,
    status: z.enum(["not_requested", "pending", "invoiced", "cancelled"]).default("pending"),
    fiscal_profile_id: optionalUuid,
    invoice_date: optionalDate,
    cfdi_uuid: optionalCfdiUuid,
    series: optionalText(25),
    folio: optionalText(40),
    notes: optionalText(500),
  })
  .transform((v) => (v.invoice_required ? { ...v, status: v.status === "not_requested" ? ("pending" as const) : v.status } : { ...v, status: "not_requested" as const }))
  .superRefine((v, ctx) => {
    if (v.status === "invoiced" && !v.cfdi_uuid) ctx.addIssue({ code: "custom", path: ["cfdi_uuid"], message: "Para marcarla como facturada escribe el folio fiscal" });
    if (v.status === "invoiced" && !v.invoice_date) ctx.addIssue({ code: "custom", path: ["invoice_date"], message: "Escribe la fecha de la factura" });
  });

export function parseInvoiceStatus(v: string | string[] | undefined): "pending" | "invoiced" | "cancelled" | "all" {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "invoiced" || s === "cancelled" || s === "all" ? s : "pending";
}
