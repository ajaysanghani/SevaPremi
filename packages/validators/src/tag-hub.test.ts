import { describe, it, expect } from 'vitest';
import {
  TAG_HUB_SCOPES,
  TAG_HUB_VIEWS,
  VIEWS_BY_SCOPE,
  DEFAULT_VIEW_BY_SCOPE,
  resolveDefaultView,
  tagHubScope,
  tagHubView,
  tagSlug,
  type TagHubScope,
  type TagHubView,
} from './tag-hub';

describe('tag-hub validators', () => {
  it('exposes the 3 fixed scopes', () => {
    expect(TAG_HUB_SCOPES).toEqual(['cluster', 'district', 'pan-india']);
  });

  it('exposes the 6 sub-filter views', () => {
    expect(TAG_HUB_VIEWS).toEqual(['my-area', 'locality', 'region', 'city', 'state', 'zone']);
  });

  it('every scope has exactly 2 views and a default within those views', () => {
    for (const scope of TAG_HUB_SCOPES) {
      const views = VIEWS_BY_SCOPE[scope];
      expect(views).toHaveLength(2);
      const def = DEFAULT_VIEW_BY_SCOPE[scope];
      expect((views as readonly TagHubView[]).includes(def)).toBe(true);
    }
  });

  it('resolveDefaultView returns the matching default when view absent', () => {
    expect(resolveDefaultView('cluster', undefined)).toBe('my-area');
    expect(resolveDefaultView('district', undefined)).toBe('city');
    expect(resolveDefaultView('pan-india', undefined)).toBe('state');
  });

  it('resolveDefaultView keeps a valid view for the scope', () => {
    expect(resolveDefaultView('cluster', 'locality')).toBe('locality');
    expect(resolveDefaultView('district', 'region')).toBe('region');
    expect(resolveDefaultView('pan-india', 'zone')).toBe('zone');
  });

  it('resolveDefaultView replaces invalid view with default', () => {
    expect(resolveDefaultView('cluster', 'state' as TagHubView)).toBe('my-area');
    expect(resolveDefaultView('district', 'my-area' as TagHubView)).toBe('city');
  });

  it('tagHubScope rejects unknown values', () => {
    expect(tagHubScope.safeParse('cluster').success).toBe(true);
    expect(tagHubScope.safeParse('global').success).toBe(false);
  });

  it('tagHubView rejects unknown values', () => {
    expect(tagHubView.safeParse('city').success).toBe(true);
    expect(tagHubView.safeParse('country').success).toBe(false);
  });

  it('tagSlug accepts kebab-case slugs', () => {
    expect(tagSlug.safeParse('food').success).toBe(true);
    expect(tagSlug.safeParse('gov-gap').success).toBe(true);
    expect(tagSlug.safeParse('mental-health').success).toBe(true);
  });

  it('tagSlug rejects uppercase, spaces, and underscores', () => {
    expect(tagSlug.safeParse('Food').success).toBe(false);
    expect(tagSlug.safeParse('food security').success).toBe(false);
    expect(tagSlug.safeParse('food_security').success).toBe(false);
  });
});

describe('the 9-level model is exactly 3 tabs × 2 sub-filters', () => {
  it('exposes 3 scopes × 2 views = 6 sub-filter slots, 9 conceptual levels (3 tabs + 6 views)', () => {
    const totalSubFilters = TAG_HUB_SCOPES.flatMap((s: TagHubScope) => VIEWS_BY_SCOPE[s]).length;
    expect(totalSubFilters).toBe(6);
    expect(TAG_HUB_SCOPES.length + totalSubFilters).toBe(9);
  });
});
