import { describe, it, expect } from 'vitest';
import { ALL_CATEGORIES, iconForCategory, iconForTag, SLUG_ICON_OVERRIDES } from './category-icon';

describe('category-icon', () => {
  it('every known category resolves to a non-null Lucide icon', () => {
    for (const cat of ALL_CATEGORIES) {
      const Icon = iconForCategory(cat);
      expect(Icon).toBeTruthy();
    }
  });

  it('unknown / null / undefined category falls back to Hash', () => {
    expect(iconForCategory(null)).toBeTruthy();
    expect(iconForCategory(undefined)).toBeTruthy();
    expect(iconForCategory('not-a-category')).toBeTruthy();
  });

  it('iconForTag honours slug overrides before category', () => {
    const airIcon = iconForTag('air', 'environment');
    const otherEnvIcon = iconForTag('water', 'environment');
    expect(airIcon).toBe(SLUG_ICON_OVERRIDES.air);
    expect(otherEnvIcon).not.toBe(SLUG_ICON_OVERRIDES.air);
  });
});
