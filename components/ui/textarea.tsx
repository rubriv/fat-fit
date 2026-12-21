import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-20 w-full rounded-[10px] border border-input bg-card px-3 py-2.5 text-base outline-none placeholder:text-[#8f877f] focus-visible:border-[#8f877f] focus-visible:ring-[3px] focus-visible:ring-[#1a1714]/8 disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
