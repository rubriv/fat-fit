import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 w-full min-w-0 rounded-[10px] border border-input bg-card px-3 py-2 text-base outline-none transition-[color,box-shadow] placeholder:text-[#8f877f] disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted-foreground md:h-10 md:text-sm",
        "focus-visible:border-[#8f877f] focus-visible:ring-[3px] focus-visible:ring-[#1a1714]/8",
        "aria-invalid:border-destructive aria-invalid:border-[1.5px] aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
