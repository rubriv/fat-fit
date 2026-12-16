import { switchBusiness } from "@/features/business/actions";

export function BusinessSwitcher({ current, businesses }: { current: string; businesses: { id: string; name: string }[] }) {
  if (businesses.length < 2) return null;
  return (
    <form action={switchBusiness} className="flex items-center gap-2">
      <select name="businessId" defaultValue={current} className="h-9 flex-1 rounded-lg border border-input bg-card px-2 text-sm">
        {businesses.map((b) => (
          <option key={b.id} value={b.id}>{b.name}</option>
        ))}
      </select>
      <button type="submit" className="h-9 rounded-lg border border-border px-2 text-xs">Cambiar</button>
    </form>
  );
}
