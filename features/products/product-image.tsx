"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "./schemas";
import { setProductImage } from "./actions";

const MAX_SIDE = 1200;

/** Downscales big phone photos and re-encodes as WebP before upload. */
async function toWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/webp", 0.85));
}

export function ProductImage({ businessId, productId, imageUrl, name }: { businessId: string; productId: string; imageUrl: string | null; name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [, start] = useTransition();

  async function onFile(file: File) {
    if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return toast.error("Usa una imagen JPG, PNG o WebP.");
    if (file.size > IMAGE_MAX_BYTES * 4) return toast.error("La imagen es demasiado grande.");
    setBusy(true);
    try {
      const blob = await toWebp(file);
      if (blob.size > IMAGE_MAX_BYTES) throw new Error("too big");
      const path = `${businessId}/products/${productId}/${crypto.randomUUID()}.webp`;
      const { error } = await createClient().storage.from("product-images").upload(path, blob, { contentType: "image/webp", upsert: false });
      if (error) throw error;
      const res = await setProductImage(productId, path);
      (res?.ok ? toast.success : toast.error)(res?.message ?? "");
      start(() => router.refresh());
    } catch {
      toast.error("No se pudo subir la imagen.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function onRemove() {
    setBusy(true);
    const res = await setProductImage(productId, null);
    (res?.ok ? toast.success : toast.error)(res?.message ?? "");
    setBusy(false);
    start(() => router.refresh());
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-secondary">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed URL from Supabase Storage
          <img src={imageUrl} alt={name} className="size-full object-cover" />
        ) : (
          <ImagePlus className="size-8 text-muted-foreground" />
        )}
      </div>
      <div className="flex flex-col gap-2">
        <input ref={input} type="file" accept={IMAGE_TYPES.join(",")} className="hidden" aria-label="Imagen del producto" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} {imageUrl ? "Cambiar foto" : "Subir foto"}
        </Button>
        {imageUrl ? (
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onRemove}><Trash2 /> Quitar</Button>
        ) : null}
      </div>
    </div>
  );
}
