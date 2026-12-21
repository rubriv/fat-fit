import { TIMEZONES } from "@/features/business/schemas";
import { cn } from "@/lib/utils";

export function TimezoneSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "flex h-11 w-full rounded-[10px] border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/15 md:h-10 md:text-sm",
        className,
      )}
      {...props}
    >
      {TIMEZONES.map((t) => (
        <option key={t.value} value={t.value}>{t.label}</option>
      ))}
    </select>
  );
}
