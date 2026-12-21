"use client";

import { createContext, useCallback, useContext, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

type ListTransition = { isPending: boolean; navigate: (search: URLSearchParams) => void };

const Ctx = createContext<ListTransition | null>(null);

/**
 * Filter navigations run as a client-side transition: the layout, header and
 * filters stay mounted (search params keep the page's state key), and the old
 * results stay on screen until the new ones arrive.
 */
export function ListTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isPending, start] = useTransition();
  // Read the path at call time, not via usePathname(): this provider sits in the
  // layout's static shell, where reading URL data would block prerendering.
  const navigate = useCallback(
    (search: URLSearchParams) => {
      const qs = search.toString();
      const path = window.location.pathname;
      start(() => router.replace(qs ? `${path}?${qs}` : path, { scroll: false }));
    },
    [router],
  );
  const value = useMemo(() => ({ isPending, navigate }), [isPending, navigate]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useListTransition(): ListTransition {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useListTransition needs <ListTransitionProvider>");
  return ctx;
}

/** Wraps a list's results: dims them and marks them busy while a filter loads. */
export function PendingResults({ children, className }: { children: React.ReactNode; className?: string }) {
  const { isPending } = useListTransition();
  return (
    <div
      aria-busy={isPending || undefined}
      data-pending={isPending || undefined}
      className={cn("relative transition-opacity duration-150 data-[pending]:pointer-events-none data-[pending]:opacity-55", className)}
    >
      {isPending ? (
        <div aria-hidden="true" className="absolute inset-x-0 -top-2 z-10 h-0.5 overflow-hidden rounded-full">
          <div className="h-full w-1/3 animate-[list-progress_1s_ease-in-out_infinite] rounded-full bg-primary motion-reduce:animate-none motion-reduce:w-full motion-reduce:opacity-60" />
        </div>
      ) : null}
      {children}
    </div>
  );
}
