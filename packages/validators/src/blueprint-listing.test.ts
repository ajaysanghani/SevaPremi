import { describe, it, expect } from 'vitest';
import {
  BLUEPRINT_LISTING_PRICING_MODES,
  BLUEPRINT_LISTING_STATUSES,
  PLATFORM_PCT_DEFAULT,
  NGO_PCT_MIN,
  NGO_PCT_MAX_AT_DEFAULT_PLATFORM,
  DESIGNER_PCT_MIN,
  computeDesignerPct,
  validateSplitPcts,
  blueprintListingUpsert,
  formatPaise,
} from './blueprint-listing';

describe('constants', () => {
  it('pricing modes are free | fixed | pwyw', () => {
    expect(BLUEPRINT_LISTING_PRICING_MODES).toEqual(['free', 'fixed', 'pwyw']);
  });

  it('statuses are draft | active | archived', () => {
    expect(BLUEPRINT_LISTING_STATUSES).toEqual(['draft', 'active', 'archived']);
  });

  it('platform default 30, ngo floor 10, designer floor 40', () => {
    expect(PLATFORM_PCT_DEFAULT).toBe(30);
    expect(NGO_PCT_MIN).toBe(10);
    expect(DESIGNER_PCT_MIN).toBe(40);
  });

  it('ngo max at default platform = 30 (leaves designer exactly at floor)', () => {
    expect(NGO_PCT_MAX_AT_DEFAULT_PLATFORM).toBe(30);
    expect(computeDesignerPct(NGO_PCT_MAX_AT_DEFAULT_PLATFORM, PLATFORM_PCT_DEFAULT)).toBe(
      DESIGNER_PCT_MIN,
    );
  });
});

describe('computeDesignerPct', () => {
  it('returns remainder so all three sum to 100', () => {
    expect(computeDesignerPct(10, 30)).toBe(60);
    expect(computeDesignerPct(20, 25)).toBe(55);
    expect(computeDesignerPct(30, 30)).toBe(40);
  });
});

describe('validateSplitPcts', () => {
  it('returns null for a valid split', () => {
    expect(validateSplitPcts(10, 30)).toBeNull();
    expect(validateSplitPcts(20, 30)).toBeNull();
    expect(validateSplitPcts(30, 30)).toBeNull(); // designer = 40 (exactly at floor)
  });

  it('rejects ngo_pct below floor', () => {
    expect(validateSplitPcts(9, 30)).not.toBeNull();
  });

  it('rejects ngo_pct that pushes designer below 40', () => {
    // ngo=31, platform=30 → designer=39 < 40
    expect(validateSplitPcts(31, 30)).not.toBeNull();
  });

  it('rejects platform_pct out of range', () => {
    expect(validateSplitPcts(10, 19)).not.toBeNull();
    expect(validateSplitPcts(10, 41)).not.toBeNull();
  });

  it('defaults platform_pct to 30', () => {
    expect(validateSplitPcts(10)).toBeNull(); // uses default 30
  });
});

describe('blueprintListingUpsert — pricing_mode: free', () => {
  it('accepts a minimal free listing', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'free' });
    expect(result.success).toBe(true);
  });

  it('applies defaults: ngo_pct=10, promo_opt_in=false, status=draft', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'free' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.ngo_pct).toBe(10);
      expect(result.data.promo_opt_in).toBe(false);
      expect(result.data.status).toBe('draft');
    }
  });

  it('accepts active status', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'free', status: 'active' });
    expect(result.success).toBe(true);
  });
});

describe('blueprintListingUpsert — pricing_mode: fixed', () => {
  it('accepts a valid fixed listing', () => {
    const result = blueprintListingUpsert.safeParse({
      pricing_mode: 'fixed',
      price_paise: 50000,
    });
    expect(result.success).toBe(true);
  });

  it('rejects fixed pricing with no price_paise', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'fixed' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('price_paise'))).toBe(true);
    }
  });

  it('rejects fixed pricing with price_paise = 0', () => {
    const result = blueprintListingUpsert.safeParse({
      pricing_mode: 'fixed',
      price_paise: 0,
    });
    expect(result.success).toBe(false);
  });
});

describe('blueprintListingUpsert — pricing_mode: pwyw', () => {
  it('accepts a valid PWYW listing', () => {
    const result = blueprintListingUpsert.safeParse({
      pricing_mode: 'pwyw',
      min_pwyw_paise: 10000,
    });
    expect(result.success).toBe(true);
  });

  it('rejects PWYW with no min_pwyw_paise', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'pwyw' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('min_pwyw_paise'))).toBe(true);
    }
  });
});

describe('blueprintListingUpsert — ngo_pct split validation', () => {
  it('rejects ngo_pct below 10', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'free', ngo_pct: 9 });
    expect(result.success).toBe(false);
  });

  it('rejects ngo_pct above 30 (would push designer below 40 with platform=30)', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'free', ngo_pct: 31 });
    expect(result.success).toBe(false);
  });

  it('accepts ngo_pct exactly at ceiling (30)', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'free', ngo_pct: 30 });
    expect(result.success).toBe(true);
  });
});

describe('blueprintListingUpsert — unknown pricing_mode', () => {
  it('rejects an unknown pricing_mode', () => {
    const result = blueprintListingUpsert.safeParse({ pricing_mode: 'subscription' });
    expect(result.success).toBe(false);
  });
});

describe('formatPaise', () => {
  it('formats 50000 paise as ₹500', () => {
    expect(formatPaise(50000)).toContain('500');
  });

  it('formats 100 paise as ₹1', () => {
    expect(formatPaise(100)).toContain('1');
  });
});
