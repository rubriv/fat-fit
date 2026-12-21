import { cn } from "@/lib/utils";

/** On/off setting shown as a row with a switch. Submits like a normal checkbox. */
export function CheckboxCard({ name, defaultChecked, title, description, className }: { name: string; defaultChecked: boolean; title: string; description?: string; className?: string }) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-4 rounded-xl border border-border bg-card px-4 py-3", className)}>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block text-sm font-semibold">{title}</span>
        {description ? <span className="block text-[13px] leading-snug text-muted-foreground">{description}</span> : null}
      </span>
      <input type="checkbox" role="switch" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="relative h-6 w-10 shrink-0 rounded-full bg-[#d9d2ca] transition-colors after:absolute after:left-[3px] after:top-[3px] after:size-[18px] after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-4 peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/25"
      />
    </label>
  );
}
