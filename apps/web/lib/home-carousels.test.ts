import { describe, it, expect, vi } from 'vitest';
import { seededShuffle } from './seed-prng';

const mockQueryBuilder = {
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  is: vi.fn().mockReturnThis(),
  lte: vi.fn().mockReturnThis(),
  gte: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  limit: vi.fn().mockResolvedValue({ data: [], error: new Error('DB unavailable') }),
};

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
  createPublicClient: vi.fn(() => ({
    from: vi.fn(() => mockQueryBuilder),
  })),
}));

import { getHomeCarouselData } from './home-carousels';

describe('carousel seeding (used by homepage ISR)', () => {
  it('same seed produces same order across two calls', () => {
    const items = Array.from({ length: 15 }, (_, i) => ({ id: String(i) }));
    const seed = Math.floor(Date.now() / 1_800_000);
    expect(seededShuffle(items, seed)).toEqual(seededShuffle(items, seed));
  });

  it('different per-carousel seeds give different orders for identical inputs', () => {
    const items = Array.from({ length: 15 }, (_, i) => ({ id: String(i) }));
    const seed = 100;
    const problems = seededShuffle(items, seed);
    const solvers = seededShuffle(items, seed + 1);
    expect(problems).not.toEqual(solvers);
  });

  it('slicing to 6 after shuffle gives 6 distinct items', () => {
    const items = Array.from({ length: 30 }, (_, i) => ({ id: String(i) }));
    const result = seededShuffle(items, 1).slice(0, 6);
    expect(result).toHaveLength(6);
    const ids = result.map((x) => x.id);
    expect(new Set(ids).size).toBe(6);
  });
});

describe('getHomeCarouselData', () => {
  it('returns empty arrays when the supabase client throws', async () => {
    const result = await getHomeCarouselData('en');
    expect(result).toEqual({ problems: [], events: [], stories: [] });
  });
});
