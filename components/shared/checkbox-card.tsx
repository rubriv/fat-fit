export function CheckboxCard({ name, defaultChecked, title, description }: { name: string; defaultChecked: boolean; title: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] border-border bg-card p-3 has-[:checked]:border-caramel has-[:checked]:bg-primary-soft/60">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 size-4 accent-[var(--primary)]" />
      <span className="space-y-0.5">
        <span className="block text-sm font-medium">{title}</span>
        {description ? <span className="block text-xs text-muted-foreground">{description}</span> : null}
      </span>
    </label>
  );
}
