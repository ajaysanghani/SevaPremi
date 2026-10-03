import { describe, it, expect } from 'vitest';
import { groupInterestRows } from './interests';

describe('groupInterestRows', () => {
  it('splits category, tag and locality follows into separate lists', () => {
    const rows = [
      { entity_type: 'category', entity_id: 'cat-1' },
      { entity_type: 'locality', entity_id: 'loc-1' },
      { entity_type: 'tag', entity_id: 'tag-1' },
      { entity_type: 'category', entity_id: 'cat-2' },
      { entity_type: 'locality', entity_id: 'loc-2' },
    ];
    expect(groupInterestRows(rows)).toEqual({
      categoryIds: ['cat-1', 'cat-2'],
      tagIds: ['tag-1'],
      localityIds: ['loc-1', 'loc-2'],
    });
  });

  it('preserves row order within each bucket', () => {
    const rows = [
      { entity_type: 'locality', entity_id: 'b' },
      { entity_type: 'locality', entity_id: 'a' },
      { entity_type: 'locality', entity_id: 'c' },
    ];
    expect(groupInterestRows(rows).localityIds).toEqual(['b', 'a', 'c']);
  });

  it('ignores unknown / unsupported entity types', () => {
    const rows = [
      { entity_type: 'category', entity_id: 'cat-1' },
      { entity_type: 'swavikas_track', entity_id: 'track-1' },
      { entity_type: 'profile', entity_id: 'prof-1' },
      { entity_type: null, entity_id: 'null-type' },
    ];
    expect(groupInterestRows(rows)).toEqual({
      categoryIds: ['cat-1'],
      tagIds: [],
      localityIds: [],
    });
  });

  it('returns empty lists for null / undefined / empty input', () => {
    const empty = { categoryIds: [], tagIds: [], localityIds: [] };
    expect(groupInterestRows(null)).toEqual(empty);
    expect(groupInterestRows(undefined)).toEqual(empty);
    expect(groupInterestRows([])).toEqual(empty);
  });
});
