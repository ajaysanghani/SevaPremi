// Problem → funnel helpers. The two next steps off a problem are Solution
// Templates (universal) and Action Circles (local). These pure builders are
// shared by the data layer (counts) and the listing page (button hrefs) so the
// link shape stays in one place and is unit-testable without a DB or render.

export function solutionsForProblemHref(slug: string): string {
  return `/solution-blueprints?problem=${encodeURIComponent(slug)}`;
}

export function actionCirclesForProblemHref(slug: string): string {
  return `/action-circles?problem=${encodeURIComponent(slug)}`;
}

// Group link rows into a count keyed by the referenced problem's content id.
// Null/undefined keys are skipped (e.g. a solution not inspired by any problem).
export function tallyByKey<T>(
  rows: T[],
  key: (row: T) => string | null | undefined,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const k = key(row);
    if (!k) continue;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return counts;
}
