// Object names are "{business_id}/{entity}/{owner_id}/{uuid}.{ext}" (see migration 0008).
// Server actions only accept paths built this way for the caller's business.

export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
export const INVOICE_TYPES = ["application/pdf", "application/xml", "text/xml"] as const;
export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf", "application/xml": "xml", "text/xml": "xml",
};

export function extensionFor(mime: string): string | null {
  return EXT[mime] ?? null;
}

export function isTenantPath(path: string, businessId: string, entity: string, ownerId: string, exts: string[]): boolean {
  const prefix = `${businessId}/${entity}/${ownerId}/`;
  if (!path.startsWith(prefix)) return false;
  const m = /^([0-9a-f-]{36})\.([a-z]+)$/.exec(path.slice(prefix.length));
  return !!m && exts.includes(m[2]);
}
