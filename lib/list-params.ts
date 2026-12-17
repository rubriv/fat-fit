export const PAGE_SIZE = 20;

export type StatusFilter = "active" | "inactive" | "all";

export type ListParams = {
  q: string;
  page: number;
  status: StatusFilter;
  from: number;
  to: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function parseListParams(sp: RawParams, pageSize = PAGE_SIZE): ListParams {
  const q = (first(sp.q) ?? "").trim().slice(0, 100);
  const pageNum = Number.parseInt(first(sp.page) ?? "1", 10);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1;
  const s = first(sp.status);
  const status: StatusFilter = s === "inactive" || s === "all" ? s : "active";
  const from = (page - 1) * pageSize;
  return { q, page, status, from, to: from + pageSize - 1 };
}

/** Escapes characters that have meaning in PostgREST `ilike`/`or` filters. */
export function ilikePattern(q: string): string {
  return `%${q.replace(/[\\%_,()*]/g, (c) => `\\${c}`)}%`;
}
