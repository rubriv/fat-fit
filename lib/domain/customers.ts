/** Accent- and case-insensitive key used to compare customer names. */
export function nameKey(name: string) {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().replace(/\s+/g, " ").toLowerCase();
}

/** Registered customers whose name contains the typed text (best matches first). */
export function filterCustomers<T extends { name: string }>(customers: T[], typed: string, limit = 8): T[] {
  const q = nameKey(typed);
  if (!q) return customers.slice(0, limit);
  const starts: T[] = [];
  const contains: T[] = [];
  for (const c of customers) {
    const k = nameKey(c.name);
    if (k.startsWith(q) || k.includes(` ${q}`)) starts.push(c);
    else if (k.includes(q)) contains.push(c);
  }
  return [...starts, ...contains].slice(0, limit);
}

/** The registered customer whose name is exactly the typed text (ignoring case/accents), if exactly one. */
export function exactCustomer<T extends { name: string }>(customers: T[], typed: string): T | null {
  const q = nameKey(typed);
  if (!q) return null;
  const hits = customers.filter((c) => nameKey(c.name) === q);
  return hits.length === 1 ? hits[0] : null;
}

/** Orders for occasional customers carry only a typed name: expose it as `customer.name` so every screen shows it. */
export function withCustomer<T extends { customer: { name: string } | null; customer_name: string | null }>(o: T): T {
  return o.customer || !o.customer_name ? o : { ...o, customer: { name: o.customer_name } as T["customer"] };
}
