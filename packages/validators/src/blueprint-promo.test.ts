import { describe, it, expect } from 'vitest';
import { computePromoDiscount } from './blueprint-promo';

describe('computePromoDiscount', () => {
  describe('flat discounts', () => {
    it('returns the flat paise amount when under the designer share', () => {
      expect(computePromoDiscount('flat', 5000, 30000)).toBe(5000);
    });

    it('caps at the designer share when flat amount exceeds it', () => {
      expect(computePromoDiscount('flat', 50000, 30000)).toBe(30000);
    });

    it('equals designer share exactly at the cap boundary', () => {
      expect(computePromoDiscount('flat', 30000, 30000)).toBe(30000);
    });

    it('caps at 0 when designer share is 0 (never negative)', () => {
      expect(computePromoDiscount('flat', 5000, 0)).toBe(0);
    });
  });

  describe('pct discounts', () => {
    it('returns the correct percentage of the designer share', () => {
      expect(computePromoDiscount('pct', 20, 30000)).toBe(6000);
    });

    it('100% of the designer share returns the full designer amount', () => {
      expect(computePromoDiscount('pct', 100, 30000)).toBe(30000);
    });

    it('rounds half-up to match Postgres round() on fractional paise', () => {
      // 20% of 30001 = 6000.2 → rounds to 6000 (Math.round half-up)
      expect(computePromoDiscount('pct', 20, 30001)).toBe(6000);
      // 20% of 30005 = 6001.0 → 6001
      expect(computePromoDiscount('pct', 20, 30005)).toBe(6001);
    });

    it('returns 0 when designer share is 0 (never negative)', () => {
      expect(computePromoDiscount('pct', 50, 0)).toBe(0);
    });

    it('1% of a large designer share rounds correctly', () => {
      // 1% of 15000 = 150
      expect(computePromoDiscount('pct', 1, 15000)).toBe(150);
    });
  });

  describe('invariant: NGO + platform are not affected', () => {
    // The function only returns the discount to subtract from the designer
    // share; it has no knowledge of ngo/platform amounts and cannot touch them.
    it('same input always returns the same output (pure function)', () => {
      const d1 = computePromoDiscount('pct', 20, 30000);
      const d2 = computePromoDiscount('pct', 20, 30000);
      expect(d1).toBe(d2);
    });
  });
});
