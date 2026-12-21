import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { AutoSubmitForm } from "@/components/shared/auto-submit-form";
import type { ListParams } from "@/lib/list-params";

/** GET search form: keeps filters in the URL; selects apply on change, the search on Enter. */
export function ListToolbar({
  params, placeholder = "Buscar…", newHref, newLabel = "Nuevo", showStatus = true, children,
}: {
  params: ListParams; placeholder?: string; newHref?: string; newLabel?: string; showStatus?: boolean; children?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <AutoSubmitForm className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center" role="search">
        <div className="relative w-full sm:max-w-[340px] sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={params.q} placeholder={placeholder} className="pl-9" type="search" aria-label="Buscar" />
        </div>
        {children}
        {showStatus ? (
          <div className="sm:w-36">
            <NativeSelect name="status" defaultValue={params.status} aria-label="Estado">
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
              <option value="all">Todos</option>
            </NativeSelect>
          </div>
        ) : null}
        <Button type="submit" variant="outline" className="sm:sr-only">Buscar</Button>
      </AutoSubmitForm>
      {newHref ? (
        <Button asChild>
          <Link href={newHref}><Plus /> {newLabel}</Link>
        </Button>
      ) : null}
    </div>
  );
}
