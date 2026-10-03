import { describe, it, expect } from 'vitest';
import { solutionsForProblemHref, actionCirclesForProblemHref, tallyByKey } from './funnel';

describe('funnel hrefs', () => {
  it('solution-blueprints link carries the problem slug', () => {
    expect(solutionsForProblemHref('broken-road')).toBe('/solution-blueprints?problem=broken-road');
  });

  it('action-circles link carries the problem slug', () => {
    expect(actionCirclesForProblemHref('broken-road')).toBe('/action-circles?problem=broken-road');
  });

  it('encodes slugs with unsafe characters', () => {
    expect(solutionsForProblemHref('a b&c')).toBe('/solution-blueprints?problem=a%20b%26c');
  });
});

describe('tallyByKey', () => {
  it('counts solution links per problem (inspired_by_content_id)', () => {
    const rows = [
      { inspired_by_content_id: 'p1' },
      { inspired_by_content_id: 'p1' },
      { inspired_by_content_id: 'p2' },
    ];
    const counts = tallyByKey(rows, (r) => r.inspired_by_content_id);
    expect(counts.get('p1')).toBe(2);
    expect(counts.get('p2')).toBe(1);
    expect(counts.get('missing') ?? 0).toBe(0);
  });

  it('counts circle links per problem (content_id)', () => {
    const rows = [{ content_id: 'p1' }, { content_id: 'p3' }, { content_id: 'p3' }];
    const counts = tallyByKey(rows, (r) => r.content_id);
    expect(counts.get('p3')).toBe(2);
  });

  it('skips null / undefined keys', () => {
    const rows = [{ k: null }, { k: undefined }, { k: 'p1' }];
    const counts = tallyByKey(rows, (r) => r.k as string | null | undefined);
    expect(counts.size).toBe(1);
    expect(counts.get('p1')).toBe(1);
  });

  it('returns an empty map for no rows', () => {
    expect(tallyByKey([], (r: { x: string }) => r.x).size).toBe(0);
  });
});
