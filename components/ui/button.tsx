import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-semibold transition-colors active:scale-[0.98] disabled:pointer-events-none disabled:bg-secondary disabled:text-ink-soft disabled:shadow-none disabled:border-transparent [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
  {
    variants: {
      variant: {
        default: "bg-primary font-bold text-primary-foreground hover:bg-ink-soft",
        secondary: "bg-ink text-white hover:bg-ink-soft",
        outline: "border border-input bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
        ghost: "text-ink-soft hover:bg-accent hover:text-accent-foreground",
        destructive: "bg-destructive font-bold text-white hover:bg-destructive/90",
        danger: "border border-[#f2c9c6] bg-card text-destructive hover:bg-destructive-soft",
        link: "text-foreground underline underline-offset-4 hover:text-ink-soft",
      },
      size: {
        default: "h-11 px-4 md:h-10",
        sm: "h-9 px-3",
        lg: "h-12 px-5 text-[15px] md:h-11",
        icon: "size-11 md:size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
