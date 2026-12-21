import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon, title, description, action, className,
}: { icon: LucideIcon; title: string; description?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 rounded-[14px] border border-border bg-card px-6 py-10 text-center", className)}>
      <div className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-ink-soft">
        <Icon className="size-5" strokeWidth={1.9} />
      </div>
      <div className="space-y-1">
        <p className="text-[15px] font-bold">{title}</p>
        {description ? <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
