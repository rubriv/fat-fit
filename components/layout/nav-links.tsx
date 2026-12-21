"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { NAV_GROUPS, NAV_ITEMS, isAvailable, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  return <SidebarNavView pathname={usePathname()} />;
}

/** Static fallback (no active item) used while the URL is not known at prerender. */
export function SidebarNavView({ pathname = "" }: { pathname?: string }) {
  const top = NAV_ITEMS.filter((i) => !i.group);
  return (
    <nav className="flex flex-col gap-5" aria-label="Principal">
      <ul className="flex flex-col gap-0.5">
        {top.map((item) => <li key={item.href}><SidebarLink item={item} active={isActive(pathname, item.href)} /></li>)}
      </ul>
      {NAV_GROUPS.map((group) => (
        <div key={group} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground">{group}</p>
          <ul className="flex flex-col gap-0.5">
            {NAV_ITEMS.filter((i) => i.group === group).map((item) => (
              <li key={item.href}><SidebarLink item={item} active={isActive(pathname, item.href)} /></li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Items pinned to the bottom of the sidebar (Ajustes). */
export function SidebarAccountNav() {
  return <SidebarAccountNavView pathname={usePathname()} />;
}

export function SidebarAccountNavView({ pathname = "" }: { pathname?: string }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {NAV_ITEMS.filter((i) => i.group === "account").map((item) => (
        <li key={item.href}><SidebarLink item={item} active={isActive(pathname, item.href)} /></li>
      ))}
    </ul>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  const base = "flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors";
  if (!isAvailable(item)) {
    return (
      <span className={cn(base, "cursor-default text-muted-foreground")} aria-disabled="true" title="Disponible pronto">
        <Icon className="size-[18px]" />
        <span className="flex-1">{item.label}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wide">Pronto</span>
      </span>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(base, active ? "bg-primary-soft font-bold text-primary-ink" : "font-medium text-ink-soft hover:bg-accent")}
    >
      <Icon className={cn("size-[18px]", active ? "text-primary" : "text-muted-foreground")} strokeWidth={1.9} />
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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-safe md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const enabled = isAvailable(item);
          const active = isActive(pathname, item.href);
          const cls = cn(
            "flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-semibold",
            active ? "text-primary-ink" : enabled ? "text-ink-soft" : "text-muted-foreground",
          );
          return (
            <li key={item.href}>
              {enabled ? (
                <Link href={item.href} className={cls} aria-current={active ? "page" : undefined}>
                  <Icon className={cn("size-[22px]", active ? "text-primary" : undefined)} strokeWidth={active ? 2.2 : 1.8} />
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
          <Link href="/more" className={cn("flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-semibold", moreActive ? "text-primary-ink" : "text-ink-soft")}>
            <MoreHorizontal className="size-[22px]" strokeWidth={1.8} />
            Más
          </Link>
        </li>
      </ul>
    </nav>
  );
}
