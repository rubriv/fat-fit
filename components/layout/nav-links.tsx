"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { NAV_ITEMS, isAvailable, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  return <SidebarNavView pathname={usePathname()} />;
}

/** Static fallback (no active item) used while the URL is not known at prerender. */
export function SidebarNavView({ pathname = "" }: { pathname?: string }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Principal">
      {NAV_ITEMS.map((item) => (
        <SidebarLink key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
    </nav>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  const base = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors";
  if (!isAvailable(item)) {
    return (
      <span className={cn(base, "cursor-default text-muted-foreground/60")} aria-disabled="true" title="Disponible pronto">
        <Icon className="size-4" />
        <span className="flex-1">{item.label}</span>
        <span className="text-[10px] uppercase tracking-wide">Pronto</span>
      </span>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(base, active ? "bg-primary-soft font-bold text-primary" : "text-foreground/75 hover:bg-accent")}
    >
      <Icon className="size-4" />
      {item.label}
    </Link>
  );
}

export function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

export function BottomNavView({ pathname = "" }: { pathname?: string }) {
  const items = NAV_ITEMS.filter((i) => i.mobile);
  const moreActive = pathname !== "" && !items.some((i) => isActive(pathname, i.href)) && pathname !== "/";
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md pb-safe md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const enabled = isAvailable(item);
          const active = isActive(pathname, item.href);
          const cls = cn(
            "flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-semibold",
            active ? "text-primary" : enabled ? "text-muted-foreground" : "text-muted-foreground/50",
          );
          return (
            <li key={item.href}>
              {enabled ? (
                <Link href={item.href} className={cls} aria-current={active ? "page" : undefined}>
                  <Icon className="size-6" strokeWidth={active ? 2.4 : 2} />
                  {item.label}
                </Link>
              ) : (
                <span className={cls} aria-disabled="true">
                  <Icon className="size-6" />
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
        <li>
          <Link href="/more" className={cn("flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-semibold", moreActive ? "text-primary" : "text-muted-foreground")}>
            <MoreHorizontal className="size-6" />
            Más
          </Link>
        </li>
      </ul>
    </nav>
  );
}
