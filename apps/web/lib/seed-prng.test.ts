import { describe, it, expect } from 'vitest';
import { seededShuffle } from './seed-prng';

describe('seededShuffle', () => {
  it('returns the same order for the same seed', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const a = seededShuffle(items, 42);
    const b = seededShuffle(items, 42);
    expect(a).toEqual(b);
  });

  it('returns a different order for a different seed', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const a = seededShuffle(items, 42);
    const b = seededShuffle(items, 99);
    expect(a).not.toEqual(b);
  });

  it('returns all items (no duplicates, no drops)', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    const result = seededShuffle(items, 7);
    expect(result).toHaveLength(items.length);
    expect(result.sort()).toEqual([...items].sort());
  });

  it('does not mutate the original array', () => {
    const items = [1, 2, 3];
    const original = [...items];
    seededShuffle(items, 1);
    expect(items).toEqual(original);
  });

  it('handles an empty array', () => {
    expect(seededShuffle([], 1)).toEqual([]);
  });

  it('handles a single-item array', () => {
    expect(seededShuffle([42], 1)).toEqual([42]);
  });
});
