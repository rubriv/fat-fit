"use client";

import * as React from "react";
import { Dialog as P } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const Dialog = P.Root;
const DialogTrigger = P.Trigger;
const DialogClose = P.Close;

/**
 * Bottom sheet on phones, centered dialog from `sm` up. Content scrolls; a
 * `DialogFooter` placed last stays pinned to the bottom with its own padding.
 */
function DialogContent({ className, children, ...props }: React.ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Overlay className="fixed inset-0 z-50 bg-[#1a1714]/50" />
      <P.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-[20px] bg-card shadow-[0_24px_64px_rgba(26,23,20,0.28)] outline-none",
          "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88dvh] sm:w-full sm:max-w-[520px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl",
          className,
        )}
        {...props}
      >
        <span aria-hidden="true" className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-[#d9d2ca] sm:hidden" />
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4 has-[[data-slot=dialog-footer]]:pb-0 sm:px-6 sm:pt-6">{children}</div>
        <P.Close className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-lg text-ink-soft hover:bg-accent sm:right-4 sm:top-4 sm:size-9" aria-label="Cerrar">
          <X className="size-5 sm:size-[18px]" />
        </P.Close>
      </P.Content>
    </P.Portal>
  );
}
function DialogTitle({ className, ...props }: React.ComponentProps<typeof P.Title>) {
  return <P.Title className={cn("mb-1 pr-10 text-lg font-bold leading-snug sm:text-[19px]", className)} {...props} />;
}
function DialogDescription({ className, ...props }: React.ComponentProps<typeof P.Description>) {
  return <P.Description className={cn("mb-5 pr-6 text-sm leading-relaxed text-muted-foreground", className)} {...props} />;
}
/** Action row: secondary action left of primary; on phones they share the row (1fr / 2fr). */
function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "sticky bottom-0 -mx-5 mt-2 grid grid-cols-[1fr_2fr] gap-2.5 border-t border-border bg-subtle px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3",
        "sm:-mx-6 sm:flex sm:justify-end sm:px-6 sm:py-4 sm:[&>*]:h-10",
        className,
      )}
      {...props}
    />
  );
}

export { Dialog, DialogTrigger, DialogClose, DialogContent, DialogTitle, DialogDescription, DialogFooter };
