import { describe, expect, it } from 'vitest';
import { interleaveSolvers, type SolverCard } from './home-solvers';

function card(kind: SolverCard['kind'], username: string, featured = false): SolverCard {
  return {
    kind,
    username,
    displayName: username,
    initials: username.slice(0, 2).toUpperCase(),
    headline: null,
    tags: [],
    featured,
  };
}

describe('interleaveSolvers', () => {
  it('alternates expert and innovator, expert first', () => {
    const experts = [card('expert', 'e1'), card('expert', 'e2')];
    const innovators = [card('innovator', 'i1'), card('innovator', 'i2')];
    expect(interleaveSolvers(experts, innovators, 6).map((c) => c.username)).toEqual([
      'e1',
      'i1',
      'e2',
      'i2',
    ]);
  });

  it('caps at the limit', () => {
    const experts = [card('expert', 'e1'), card('expert', 'e2'), card('expert', 'e3')];
    const innovators = [card('innovator', 'i1'), card('innovator', 'i2'), card('innovator', 'i3')];
    const out = interleaveSolvers(experts, innovators, 3);
    expect(out).toHaveLength(3);
    expect(out.map((c) => c.username)).toEqual(['e1', 'i1', 'e2']);
  });

  it('handles an empty list on either side without gaps', () => {
    expect(interleaveSolvers([], [card('innovator', 'i1')], 6).map((c) => c.username)).toEqual([
      'i1',
    ]);
    expect(interleaveSolvers([card('expert', 'e1')], [], 6).map((c) => c.username)).toEqual(['e1']);
    expect(interleaveSolvers([], [], 6)).toEqual([]);
  });

  it('drains the longer list once the shorter is exhausted', () => {
    const experts = [card('expert', 'e1'), card('expert', 'e2'), card('expert', 'e3')];
    const innovators = [card('innovator', 'i1')];
    expect(interleaveSolvers(experts, innovators, 6).map((c) => c.username)).toEqual([
      'e1',
      'i1',
      'e2',
      'e3',
    ]);
  });
});
