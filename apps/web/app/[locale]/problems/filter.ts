// Pure filter + locality-resolution helpers for the /problems directory.
// Kept separate from page.tsx so the contract is snapshot-testable in Vitest
// without rendering the React tree.
//
// The DB-side query in page.tsx must produce the same filtered IDs as
// applyFilters() does against the same fixture. If you change one, change
// the other and update the snapshot.

export type ProblemRow = {
  id: string;
  slug: string;
  tags: string[];
  title: string;
  body: string;
  category: string;
  severity: number;
  status: string;
  verify_count: number;
};

export type Filters = {
  category?: string;
  status?: string;
  q?: string;
  locality?: string;
  needs_verification?: string;
  tag?: string;
  sort?: string;
};

const ALL_INDIA_LABEL = 'All India';

/**
 * Resolve the effective locality filter from URL param + cookie label.
 *
 * Rules (locked in PR-2 plan):
 *  - URL param is authoritative when present (even when empty — empty means
 *    "user explicitly cleared the locality filter")
 *  - URL absent → fall back to cookie label, unless cookie says "All India"
 *  - Cookie says All India → no filter (matches the user's stated intent)
 */
export function resolveLocality(
  urlLocality: string | undefined,
  cookieLabel: string | null | undefined,
): { value: string; source: 'url' | 'cookie' | 'none' } {
  if (urlLocality !== undefined) {
    return { value: urlLocality, source: urlLocality ? 'url' : 'none' };
  }
  if (cookieLabel && cookieLabel !== ALL_INDIA_LABEL) {
    return { value: cookieLabel, source: 'cookie' };
  }
  return { value: '', source: 'none' };
}

export function parseStatusList(status: string | undefined): string[] {
  if (!status) return [];
  return status
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseTagList(tag: string | undefined): string[] {
  if (!tag) return [];
  return tag
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function applyFilters<T extends ProblemRow>(
  rows: T[],
  filters: Filters,
  effectiveLocality = '',
): T[] {
  const statuses = parseStatusList(filters.status);
  const tags = parseTagList(filters.tag);
  const needsVerification = filters.needs_verification === '1';
  const q = filters.q?.toLowerCase() ?? '';
  const locality = effectiveLocality.toLowerCase();

  return rows.filter((p) => {
    if (filters.category && p.category !== filters.category) return false;
    if (statuses.length > 0 && !statuses.includes(p.status)) return false;
    if (q && !p.title.toLowerCase().includes(q) && !p.body.toLowerCase().includes(q)) return false;
    if (
      locality &&
      !p.title.toLowerCase().includes(locality) &&
      !p.body.toLowerCase().includes(locality) &&
      !p.tags.some((t) => t.toLowerCase().includes(locality))
    )
      return false;
    if (tags.length > 0 && !tags.every((t) => p.tags.map((x) => x.toLowerCase()).includes(t)))
      return false;
    if (
      needsVerification &&
      !(p.verify_count < 3 && p.status !== 'resolved' && p.status !== 'archived')
    )
      return false;
    return true;
  });
}

export function sortProblems<T extends { severity: number; created_at?: string }>(
  rows: T[],
  sort: string | undefined,
): T[] {
  if (sort === 'severity') {
    return [...rows].sort((a, b) => b.severity - a.severity);
  }
  return rows;
}

export function computeStatusCounts(rows: ProblemRow[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) {
    out[r.status] = (out[r.status] ?? 0) + 1;
  }
  return out;
}
