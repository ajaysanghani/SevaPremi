import { describe, it, expect } from 'vitest';
import {
  profileFacetUpsertInput,
  purposeFacetData,
  purposeSectionSaveInput,
  isRoleFacetKind,
  FACET_KINDS,
  ROLE_FACET_KINDS,
  FACET_PERSONA,
} from './profile-facet';

describe('profileFacetUpsertInput (discriminated union on facet_kind)', () => {
  it('accepts an expert facet and applies data defaults', () => {
    const r = profileFacetUpsertInput.safeParse({
      facet_kind: 'expert',
      headline: 'Public-health epidemiologist',
      tags: ['health', 'epidemiology'],
    });
    expect(r.success).toBe(true);
    if (r.success && r.data.facet_kind === 'expert') {
      expect(r.data.status).toBe('draft');
      expect(r.data.data.engagement_kind).toBe('pro_bono');
      expect(r.data.data.accepting_requests).toBe(true);
    }
  });

  it('accepts an innovator facet with venture data', () => {
    const r = profileFacetUpsertInput.safeParse({
      facet_kind: 'innovator',
      status: 'listed',
      data: { venture_name: 'CleanWater Co', stage: 'pilot', website: 'https://cw.example' },
    });
    expect(r.success).toBe(true);
    if (r.success && r.data.facet_kind === 'innovator') {
      expect(r.data.data.stage).toBe('pilot');
    }
  });

  it('rejects an unknown facet_kind', () => {
    expect(profileFacetUpsertInput.safeParse({ facet_kind: 'mentor' }).success).toBe(false);
  });

  it('rejects an invalid status and an over-long tag list', () => {
    expect(
      profileFacetUpsertInput.safeParse({ facet_kind: 'expert', status: 'published' }).success,
    ).toBe(false);
    expect(
      profileFacetUpsertInput.safeParse({
        facet_kind: 'expert',
        tags: Array.from({ length: 21 }, (_, i) => `t${i}`),
      }).success,
    ).toBe(false);
  });

  it('rejects an innovator with a bad stage or non-url website', () => {
    expect(
      profileFacetUpsertInput.safeParse({ facet_kind: 'innovator', data: { stage: 'unicorn' } })
        .success,
    ).toBe(false);
    expect(
      profileFacetUpsertInput.safeParse({ facet_kind: 'innovator', data: { website: 'not a url' } })
        .success,
    ).toBe(false);
  });

  it('maps role facet kinds to their persona key — and never purpose (ADR 018)', () => {
    expect([...FACET_KINDS]).toEqual(['expert', 'innovator', 'purpose']);
    expect([...ROLE_FACET_KINDS]).toEqual(['expert', 'innovator']);
    expect(FACET_PERSONA.expert).toBe('expert');
    expect(FACET_PERSONA.innovator).toBe('innovator');
    expect('purpose' in FACET_PERSONA).toBe(false);
    expect(isRoleFacetKind('expert')).toBe(true);
    expect(isRoleFacetKind('purpose')).toBe(false);
  });
});

describe('purposeFacetData (ADR 018 envelope)', () => {
  it('accepts an empty object and defaults the visibility map', () => {
    const r = purposeFacetData.safeParse({});
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.visibility).toEqual({});
  });

  it('accepts a filled purpose payload across sub-objects', () => {
    const r = purposeFacetData.safeParse({
      identity_extras: {
        life_purpose: 'Clean lakes for every ward',
        occupation: 'Water engineer',
        languages: ['Hindi', 'Kannada', 'English'],
      },
      learning: { topics_learning: ['Wetland restoration'], books: ['Small Is Beautiful'] },
      values: { core_values: ['Seva', 'Truthfulness'] },
      inspirations: { people: [{ name: 'Rajendra Singh', note: 'Water conservation' }] },
      visibility: { identity_extras: 'public', values: 'private' },
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.identity_extras?.languages).toHaveLength(3);
      expect(r.data.visibility.identity_extras).toBe('public');
    }
  });

  it('rejects unexpected keys at every level (.strict() — the HR10 PII gate)', () => {
    expect(purposeFacetData.safeParse({ phone: '9820020753' }).success).toBe(false);
    expect(purposeFacetData.safeParse({ identity_extras: { email: 'a@b.c' } }).success).toBe(false);
    expect(purposeFacetData.safeParse({ visibility: { aadhaar_last4: 'public' } }).success).toBe(
      false,
    );
  });

  it('bounds arrays at 20 items and items at 200 chars', () => {
    expect(
      purposeFacetData.safeParse({
        values: { core_values: Array.from({ length: 21 }, (_, i) => `v${i}`) },
      }).success,
    ).toBe(false);
    expect(purposeFacetData.safeParse({ learning: { books: ['x'.repeat(201)] } }).success).toBe(
      false,
    );
    expect(
      purposeFacetData.safeParse({ identity_extras: { life_purpose: 'x'.repeat(501) } }).success,
    ).toBe(false);
  });

  it('rejects an invalid visibility value', () => {
    expect(purposeFacetData.safeParse({ visibility: { learning: 'friends_only' } }).success).toBe(
      false,
    );
  });
});

describe('purposeSectionSaveInput (per-section editor saves)', () => {
  it('accepts a matching section + data + toggle', () => {
    const r = purposeSectionSaveInput.safeParse({
      section: 'identity_extras',
      data: { life_purpose: 'Serve my locality', languages: ['Marathi'] },
      show_on_profile: true,
    });
    expect(r.success).toBe(true);
  });

  it('rejects data shaped for a different section', () => {
    expect(
      purposeSectionSaveInput.safeParse({
        section: 'values',
        data: { life_purpose: 'wrong home' },
        show_on_profile: false,
      }).success,
    ).toBe(false);
  });

  it('rejects an unknown section key', () => {
    expect(
      purposeSectionSaveInput.safeParse({
        section: 'contact_details',
        data: {},
        show_on_profile: false,
      }).success,
    ).toBe(false);
  });
});

describe('profileFacetUpsertInput excludes purpose (single-writer, ADR 018)', () => {
  it('rejects facet_kind purpose — only purpose-actions may write purpose rows', () => {
    expect(profileFacetUpsertInput.safeParse({ facet_kind: 'purpose' }).success).toBe(false);
    expect(
      profileFacetUpsertInput.safeParse({
        facet_kind: 'purpose',
        status: 'listed',
        data: {},
      }).success,
    ).toBe(false);
  });
});
