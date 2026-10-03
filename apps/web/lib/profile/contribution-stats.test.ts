import { describe, expect, it } from 'vitest';
import {
  formatRupees,
  hasAnyPublicContribution,
  sumVerifiedHours,
  summarizeDonations,
  workHref,
} from './contribution-stats';

describe('sumVerifiedHours', () => {
  it('sums only verified and redeemed rows, handling numeric-as-string', () => {
    expect(
      sumVerifiedHours([
        { hours_earned: '2.50', status: 'verified' },
        { hours_earned: 3, status: 'verified' },
        { hours_earned: '4.25', status: 'redeemed' },
        { hours_earned: '100', status: 'pending' },
        { hours_earned: '7', status: 'rejected' },
      ]),
    ).toBe(9.75);
  });

  it('returns 0 for an empty ledger', () => {
    expect(sumVerifiedHours([])).toBe(0);
  });
});

describe('summarizeDonations', () => {
  it('counts distinct NGOs and sums paise for confirmed rows only', () => {
    const { causesSupported, donatedPaise } = summarizeDonations([
      { ngo_stakeholder_id: 'a', amount_paise: 100_00, status: 'confirmed' },
      { ngo_stakeholder_id: 'a', amount_paise: 250_00, status: 'confirmed' },
      { ngo_stakeholder_id: 'b', amount_paise: null, status: 'confirmed' },
      { ngo_stakeholder_id: 'c', amount_paise: 999_00, status: 'referred' },
      { ngo_stakeholder_id: 'd', amount_paise: 500_00, status: 'cancelled' },
    ]);
    expect(causesSupported).toBe(2);
    expect(donatedPaise).toBe(350_00);
  });
});

describe('formatRupees', () => {
  it('renders paise as Indian-grouped rupees', () => {
    expect(formatRupees(450_000)).toBe('₹4,500');
    expect(formatRupees(12_34_567_00)).toBe('₹12,34,567');
  });
});

describe('workHref', () => {
  it('maps each authored type to its public route', () => {
    expect(workHref('problem', 'potholes-100ft-road')).toBe('/problems/potholes-100ft-road');
    expect(workHref('solution_blueprint', 'ward-composting')).toBe(
      '/solution-blueprints/ward-composting',
    );
    expect(workHref('story', 'yemalur-cleanup')).toBe('/stories/yemalur-cleanup');
  });
});

describe('hasAnyPublicContribution', () => {
  it('is false when every count is zero', () => {
    expect(
      hasAnyPublicContribution({
        problemsReported: 0,
        ideasShared: 0,
        blueprintsAuthored: 0,
        storiesTold: 0,
        circlesJoined: 0,
      }),
    ).toBe(false);
  });

  it('is true when any count is positive', () => {
    expect(
      hasAnyPublicContribution({
        problemsReported: 0,
        ideasShared: 1,
        blueprintsAuthored: 0,
        storiesTold: 0,
        circlesJoined: 0,
      }),
    ).toBe(true);
  });
});
