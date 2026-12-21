import { Suspense } from "react";
import Link from "next/link";
import { Cookie, LogOut } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import { signOut } from "@/app/(auth)/actions";
import { BottomNav, BottomNavView, SidebarAccountNav, SidebarAccountNavView, SidebarNav, SidebarNavView } from "@/components/layout/nav-links";
import { BusinessSwitcher } from "@/components/layout/business-switcher";
import { ListTransitionProvider } from "@/components/shared/list-transition";
import Loading from "./loading";

// The shell (navigation) is static and prerendered; everything that reads the
// session streams in behind <Suspense> (required by Cache Components).
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 border-r border-border bg-sidebar px-3 pb-3 pt-5 md:flex">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white">
            <Cookie className="size-5" strokeWidth={1.9} />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] font-extrabold leading-tight tracking-tight">FatFit</span>
            <Suspense fallback={<span className="mt-1 block h-3 w-24 animate-pulse rounded bg-muted" />}>
              <BusinessName className="block truncate text-xs text-muted-foreground" />
            </Suspense>
          </span>
        </Link>
        <Suspense fallback={null}>
          <Switcher />
        </Suspense>
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          <Suspense fallback={<SidebarNavView />}>
            <SidebarNav />
          </Suspense>
        </div>
        <div className="flex flex-col gap-1 border-t border-border pt-3">
          <Suspense fallback={<SidebarAccountNavView />}>
            <SidebarAccountNav />
          </Suspense>
          <div className="flex items-center gap-2.5 py-1 pl-3 pr-0.5">
            <Suspense fallback={<span className="h-8 flex-1" />}>
              <Account />
            </Suspense>
            <form action={signOut}>
              <button type="submit" aria-label="Cerrar sesión" title="Cerrar sesión" className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground">
                <LogOut className="size-[18px]" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2.5 border-b border-border bg-sidebar/95 px-4 py-2.5 backdrop-blur-md pt-safe md:hidden">
          <span className="flex size-8 items-center justify-center rounded-[9px] bg-primary text-white">
            <Cookie className="size-[18px]" strokeWidth={1.9} />
          </span>
          <Suspense fallback={<span className="text-base font-extrabold">FatFit</span>}>
            <BusinessName className="truncate text-base font-extrabold" />
          </Suspense>
        </header>
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-32 pt-4 md:px-10 md:pb-12 md:pt-8">
          <ListTransitionProvider>
            <Suspense fallback={<Loading />}>{children}</Suspense>
          </ListTransitionProvider>
        </main>
      </div>
      <Suspense fallback={<BottomNavView />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

async function BusinessName({ className }: { className?: string }) {
  const { business } = await requireTenant();
  return <span className={className}>{business.name}</span>;
}

async function Account() {
  const ctx = await requireTenant();
  const email = ctx.email ?? "";
  const role: string = ctx.role;
  const initial = (email.trim()[0] ?? "·").toUpperCase();
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-[13px] font-bold text-ink-soft">{initial}</span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold leading-tight" title={email}>{email || "Mi cuenta"}</span>
        {role ? <span className="block text-xs capitalize text-muted-foreground">{ROLE_LABEL[role] ?? role}</span> : null}
      </span>
    </span>
  );
}

const ROLE_LABEL: Record<string, string> = { owner: "Dueño", admin: "Administrador", staff: "Equipo" };

async function Switcher() {
  const ctx = await requireTenant();
  return <BusinessSwitcher current={ctx.business.id} businesses={ctx.businesses} />;
}
