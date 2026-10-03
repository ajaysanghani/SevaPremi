import { FilterRail, type FilterGroup } from '@/components/filter-rail';
import type { FormatChapter } from '@/lib/circle-formats/get-formats';

type Selected = { state?: string; district?: string };

function tally(
  rows: { slug: string | null; name: string | null }[],
): { slug: string; label: string; count: number }[] {
  const map = new Map<string, { label: string; count: number }>();
  for (const r of rows) {
    if (!r.slug || !r.name) continue;
    const cur = map.get(r.slug);
    if (cur) cur.count += 1;
    else map.set(r.slug, { label: r.name, count: 1 });
  }
  return Array.from(map.entries())
    .map(([slug, v]) => ({ slug, label: v.label, count: v.count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/**
 * State / District filter rail, with facets derived from the full chapter set.
 * District options scope to the selected State.
 */
export function ChapterFilters({
  chapters,
  selected,
  basePath,
}: {
  chapters: FormatChapter[];
  selected: Selected;
  basePath: string; // no locale prefix, e.g. /sneh-milan/reading-circle
}) {
  const states = tally(chapters.map((c) => ({ slug: c.state_slug, name: c.state_name })));
  const inState = selected.state
    ? chapters.filter((c) => c.state_slug === selected.state)
    : chapters;
  const districts = tally(inState.map((c) => ({ slug: c.district_slug, name: c.district_name })));

  if (states.length === 0 && districts.length === 0) return null;

  const groups: FilterGroup[] = [];
  if (states.length > 0) {
    groups.push({
      id: 'state',
      label: 'State',
      mode: 'single',
      queryKey: 'state',
      options: states,
      active: selected.state,
      allLabel: 'All states',
      totalCount: chapters.length,
    });
  }
  if (districts.length > 0) {
    groups.push({
      id: 'district',
      label: 'District',
      mode: 'single',
      queryKey: 'district',
      options: districts,
      active: selected.district,
      allLabel: 'All districts',
      totalCount: inState.length,
    });
  }

  return (
    <FilterRail
      basePath={basePath}
      groups={groups}
      ariaLabel="Filter chapters by location"
      heading="Filter by location"
      mobileSummary="Filter by location"
      preserveParams={{ state: selected.state, district: selected.district }}
    />
  );
}
