import { describe, it, expect } from 'vitest';
import { aggregateTagCounts } from './top-tags-by-locality';

describe('aggregateTagCounts', () => {
  it('returns [] for empty input', () => {
    expect(aggregateTagCounts([])).toEqual([]);
  });

  it('counts each tag once per row', () => {
    const result = aggregateTagCounts([
      { tags: ['water', 'waste'] },
      { tags: ['water', 'air'] },
      { tags: ['water'] },
    ]);
    expect(result[0]).toEqual({ slug: 'water', count: 3 });
    expect(result.find((r) => r.slug === 'waste')?.count).toBe(1);
    expect(result.find((r) => r.slug === 'air')?.count).toBe(1);
  });

  it('handles null and empty entries gracefully', () => {
    const result = aggregateTagCounts([
      { tags: null },
      { tags: [] },
      { tags: ['water', '', 'water'] as unknown as string[] },
    ]);
    expect(result).toEqual([{ slug: 'water', count: 2 }]);
  });

  it('sorts by descending count', () => {
    const result = aggregateTagCounts([
      { tags: ['a'] },
      { tags: ['b', 'b'] },
      { tags: ['c', 'c', 'c'] },
    ]);
    expect(result.map((r) => r.slug)).toEqual(['c', 'b', 'a']);
  });
});
