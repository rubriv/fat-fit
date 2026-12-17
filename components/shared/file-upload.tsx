"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { UPLOAD_MAX_BYTES, extensionFor } from "@/lib/storage-paths";
import type { FormState } from "@/components/shared/form-message";

/**
 * Uploads a file straight to a private Storage bucket under
 * "{businessId}/{entity}/{ownerId}/{uuid}.{ext}", then lets a server action
 * validate and attach the path.
 */
export function FileUpload({
  bucket, businessId, entity, ownerId, accept, label, onUploaded,
}: {
  bucket: "receipts" | "invoices";
  businessId: string;
  entity: string;
  ownerId: string;
  accept: readonly string[];
  label: string;
  onUploaded: (path: string) => Promise<FormState>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [, start] = useTransition();

  async function onFile(file: File) {
    const type = file.type || (file.name.toLowerCase().endsWith(".xml") ? "application/xml" : "");
    const ext = extensionFor(type);
    if (!ext || !accept.includes(type)) return toast.error("Tipo de archivo no permitido.");
    if (file.size > UPLOAD_MAX_BYTES) return toast.error("El archivo pesa más de 10 MB.");
    setBusy(true);
    try {
      const path = `${businessId}/${entity}/${ownerId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await createClient().storage.from(bucket).upload(path, file, { contentType: type, upsert: false });
      if (error) throw error;
      const res = await onUploaded(path);
      (res?.ok ? toast.success : toast.error)(res?.message ?? "");
      start(() => router.refresh());
    } catch {
      toast.error("No se pudo subir el archivo.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input ref={input} type="file" accept={accept.join(",")} className="hidden" aria-label={label} onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Loader2 className="animate-spin" /> : <Paperclip />} {label}
      </Button>
    </>
  );
}
