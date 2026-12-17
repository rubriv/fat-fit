import { Suspense } from "react";
import Link from "next/link";
import { Cookie, LogOut } from "lucide-react";
import { requireTenant } from "@/lib/tenant";
import { signOut } from "@/app/(auth)/actions";
import { BottomNav, BottomNavView, SidebarNav, SidebarNavView } from "@/components/layout/nav-links";
import { BusinessSwitcher } from "@/components/layout/business-switcher";
import { Button } from "@/components/ui/button";
import Loading from "./loading";

// The shell (navigation) is static and prerendered; everything that reads the
// session streams in behind <Suspense> (required by Cache Components).
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-sidebar p-4 md:flex">
        <Link href="/dashboard" className="flex items-center gap-2 px-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-caramel/20 text-primary">
            <Cookie className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-lg font-semibold leading-none">FatFit</span>
            <Suspense fallback={<span className="mt-1 block h-3 w-24 animate-pulse rounded bg-muted" />}>
              <BusinessName className="block truncate text-xs text-muted-foreground" />
            </Suspense>
          </span>
        </Link>
        <Suspense fallback={null}>
          <Switcher />
        </Suspense>
        <div className="flex-1 overflow-y-auto">
          <Suspense fallback={<SidebarNavView />}>
            <SidebarNav />
          </Suspense>
        </div>
        <form action={signOut}>
          <Button variant="ghost" className="w-full justify-start text-muted-foreground" type="submit">
            <LogOut /> Cerrar sesión
          </Button>
        </form>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur pt-safe md:hidden">
          <span className="flex size-8 items-center justify-center rounded-lg bg-caramel/20 text-primary">
            <Cookie className="size-4" />
          </span>
          <Suspense fallback={<span className="font-display text-base font-semibold">FatFit</span>}>
            <BusinessName className="truncate font-display text-base font-semibold" />
          </Suspense>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">
          <Suspense fallback={<Loading />}>{children}</Suspense>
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

async function Switcher() {
  const ctx = await requireTenant();
  return <BusinessSwitcher current={ctx.business.id} businesses={ctx.businesses} />;
}
