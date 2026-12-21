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
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <AutoSubmitForm className="flex min-w-0 grow basis-[20rem] items-center gap-2" role="search">
        <div className="relative min-w-0 flex-1 sm:max-w-[360px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={params.q} placeholder={placeholder} className="pl-9" type="search" aria-label="Buscar" />
        </div>
        {children}
        {showStatus ? (
          <div className="w-32 shrink-0 sm:w-36">
            <NativeSelect name="status" defaultValue={params.status} aria-label="Estado">
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
              <option value="all">Todos</option>
            </NativeSelect>
          </div>
        ) : null}
        <Button type="submit" variant="outline" className="sr-only">Buscar</Button>
      </AutoSubmitForm>
      {newHref ? (
        <Button asChild className="ml-auto shrink-0">
          <Link href={newHref}><Plus /> {newLabel}</Link>
        </Button>
      ) : null}
    </div>
  );
}
