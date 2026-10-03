import { describe, it, expect } from 'vitest';
import {
  credentialLabel,
  engagementLabel,
  stageLabel,
  nameInitials,
  firstProfile,
  facetCardFromRow,
  safeHttpUrl,
  escapeLike,
  type FacetProfileRow,
} from './facet-display';

describe('escapeLike', () => {
  it('escapes %, _ and backslash; leaves plain text', () => {
    expect(escapeLike('100%')).toBe('100\\%');
    expect(escapeLike('a_b')).toBe('a\\_b');
    expect(escapeLike('a\\b')).toBe('a\\\\b');
    expect(escapeLike('plain text')).toBe('plain text');
  });
});

describe('safeHttpUrl', () => {
  it('allows http and https', () => {
    expect(safeHttpUrl('https://example.com')).toBe('https://example.com');
    expect(safeHttpUrl('http://example.com/x')).toBe('http://example.com/x');
  });
  it('rejects dangerous or malformed schemes', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('data:text/html,x')).toBeNull();
    expect(safeHttpUrl('not a url')).toBeNull();
    expect(safeHttpUrl('')).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
    expect(safeHttpUrl(undefined)).toBeNull();
  });
});

describe('facet-display labels', () => {
  it('maps known credential kinds and humanises unknown ones', () => {
    expect(credentialLabel('verified_doctor')).toBe('Verified Doctor');
    expect(credentialLabel('gov_official')).toBe('Government Official');
    expect(credentialLabel('verified_astronaut')).toBe('Verified Astronaut');
  });

  it('maps engagement + stage, returning null for empty', () => {
    expect(engagementLabel('pro_bono')).toBe('Pro bono');
    expect(engagementLabel(null)).toBeNull();
    expect(engagementLabel(undefined)).toBeNull();
    expect(stageLabel('scaling')).toBe('Scaling');
    expect(stageLabel('')).toBeNull();
  });
});

describe('nameInitials', () => {
  it('handles one, two, and many words', () => {
    expect(nameInitials('Asha')).toBe('A');
    expect(nameInitials('Asha Rao')).toBe('AR');
    expect(nameInitials('Asha Devi Rao')).toBe('AR');
    expect(nameInitials('   ')).toBe('?');
  });
});

describe('firstProfile', () => {
  const p = { username: 'a', display_name: 'A', avatar_url: null };
  it('normalises object, array, and null embeds', () => {
    expect(firstProfile(p)).toBe(p);
    expect(firstProfile([p])).toBe(p);
    expect(firstProfile([])).toBeNull();
    expect(firstProfile(null)).toBeNull();
  });
});

describe('facetCardFromRow', () => {
  const base: FacetProfileRow = {
    profile_id: '00000000-0000-0000-0000-000000000001',
    headline: '  Water systems expert  ',
    summary_md: 'bio',
    tags: ['water', 'sanitation', 'a', 'b', 'c', 'd', 'e', 'f'],
    data: {},
    featured: true,
    profiles: { username: 'asha', display_name: 'Asha Rao', avatar_url: null },
  };

  it('maps a listed facet row to card data, trimming + capping tags at 6', () => {
    const card = facetCardFromRow(base);
    expect(card).not.toBeNull();
    expect(card?.username).toBe('asha');
    expect(card?.displayName).toBe('Asha Rao');
    expect(card?.initials).toBe('AR');
    expect(card?.headline).toBe('Water systems expert');
    expect(card?.tags).toHaveLength(6);
    expect(card?.featured).toBe(true);
  });

  it('falls back to username when display_name is blank', () => {
    const card = facetCardFromRow({
      ...base,
      profiles: { username: 'asha', display_name: '  ', avatar_url: null },
    });
    expect(card?.displayName).toBe('asha');
    expect(card?.initials).toBe('A');
  });

  it('returns null when the embedded profile is missing or has no username', () => {
    expect(facetCardFromRow({ ...base, profiles: null })).toBeNull();
    expect(
      facetCardFromRow({
        ...base,
        profiles: { username: null, display_name: 'x', avatar_url: null },
      }),
    ).toBeNull();
  });

  it('normalises a blank headline to null', () => {
    expect(facetCardFromRow({ ...base, headline: '   ' })?.headline).toBeNull();
  });
});
