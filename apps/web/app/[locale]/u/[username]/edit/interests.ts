// Pure helpers for the profile-builder "Problems you want gone" step.
// Kept framework-free so they can be unit-tested in the node vitest env
// (component rendering is covered by Playwright, per repo convention).

export type InterestRow = { entity_type: string | null; entity_id: string };

export type GroupedInterests = {
  categoryIds: string[];
  tagIds: string[];
  localityIds: string[];
};

/**
 * Split the rows read from the `profile_interests` view into the three
 * follow kinds the wizard hydrates: problem categories, topic tags, and the
 * localities a member wants those problems fixed in. Unknown entity types are
 * ignored so a future widen of the view can't leak into the wrong bucket.
 */
export function groupInterestRows(rows: InterestRow[] | null | undefined): GroupedInterests {
  const grouped: GroupedInterests = { categoryIds: [], tagIds: [], localityIds: [] };
  for (const row of rows ?? []) {
    if (row.entity_type === 'category') grouped.categoryIds.push(row.entity_id);
    else if (row.entity_type === 'tag') grouped.tagIds.push(row.entity_id);
    else if (row.entity_type === 'locality') grouped.localityIds.push(row.entity_id);
  }
  return grouped;
}
