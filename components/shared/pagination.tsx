import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE, type ListParams } from "@/lib/list-params";

export function Pagination({ params, total, basePath, pageSize = PAGE_SIZE }: { params: ListParams; total: number; basePath: string; pageSize?: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return <p className="mt-4 text-center text-xs text-muted-foreground">{total} {total === 1 ? "registro" : "registros"}</p>;
  const href = (page: number) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.status !== "active") sp.set("status", params.status);
    sp.set("page", String(page));
    return `${basePath}?${sp.toString()}`;
  };
  return (
    <nav className="mt-4 flex items-center justify-between gap-2" aria-label="Paginación">
      <Button asChild variant="outline" size="sm" aria-disabled={params.page <= 1} className={params.page <= 1 ? "pointer-events-none opacity-50" : ""}>
        <Link href={href(params.page - 1)}><ChevronLeft /> Anterior</Link>
      </Button>
      <span className="text-xs text-muted-foreground">Página {params.page} de {pages} · {total} registros</span>
      <Button asChild variant="outline" size="sm" aria-disabled={params.page >= pages} className={params.page >= pages ? "pointer-events-none opacity-50" : ""}>
        <Link href={href(params.page + 1)}>Siguiente <ChevronRight /></Link>
      </Button>
    </nav>
  );
}
