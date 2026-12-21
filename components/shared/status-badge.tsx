import { Badge } from "@/components/ui/badge";

export function ActiveBadge({ active }: { active: boolean }) {
  return active ? <Badge variant="success">Activo</Badge> : <Badge variant="muted">Inactivo</Badge>;
}

/** Quiet status for tables: a colored dot and a word. */
export function ActiveDot({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${active ? "text-success" : "text-muted-foreground"}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${active ? "bg-[#2f8a55]" : "bg-[#b8b0a8]"}`} />
      {active ? "Activo" : "Inactivo"}
    </span>
  );
}
