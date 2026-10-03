import { describe, it, expect } from 'vitest';
import {
  BLUEPRINT_OUTLINE,
  BLUEPRINT_OUTLINE_VERSION,
  BLUEPRINT_LAYERS,
  BLUEPRINT_BLOCK_KINDS,
  blueprintBlockKind,
  blueprintSectionStatus,
  blueprintOutlineKeys,
  isPremiumSectionKey,
  blueprintLayerSections,
  blueprintSectionUpsertInput,
} from './blueprint-outline';
import { LEGACY_KIND_TO_SECTION_KEY, BLUEPRINT_SECTION_KINDS } from './blueprint-section';

describe('BLUEPRINT_OUTLINE', () => {
  it('has exactly 21 sections with unique keys', () => {
    expect(BLUEPRINT_OUTLINE).toHaveLength(21);
    const keys = blueprintOutlineKeys();
    expect(new Set(keys).size).toBe(21);
  });

  it('is at outline version 2', () => {
    expect(BLUEPRINT_OUTLINE_VERSION).toBe(2);
  });

  // Seeds hardcode `position` as data. If a node is inserted mid-outline
  // without the seeds being regenerated, live blueprints silently render out
  // of order — so pin the order here rather than trusting review to catch it.
  it('key order is stable', () => {
    expect(blueprintOutlineKeys()).toMatchInlineSnapshot(`
      [
        "problem-understanding",
        "vision-and-goals",
        "solution-design",
        "settlement-adaptation",
        "theory-of-change",
        "beneficiaries",
        "age-participation",
        "roles-and-team",
        "community-mobilization",
        "expert-support",
        "partnerships",
        "funding",
        "playbooks",
        "sops",
        "toolkits",
        "resources-and-assets",
        "appropriate-technology",
        "risks-and-mitigations",
        "impact-metrics",
        "milestones",
        "stories-and-evidence",
      ]
    `);
  });

  it('every section has a valid layer and block kind', () => {
    for (const s of BLUEPRINT_OUTLINE) {
      expect(BLUEPRINT_LAYERS).toContain(s.layer);
      expect(BLUEPRINT_BLOCK_KINDS).toContain(s.block);
    }
  });

  it('reference sections declare a reference target; prose/asset do not require one', () => {
    for (const s of BLUEPRINT_OUTLINE) {
      if (s.block === 'reference') expect(s.reference, s.key).toBeTruthy();
    }
  });

  it('every layer has at least one section', () => {
    for (const layer of BLUEPRINT_LAYERS) {
      expect(blueprintLayerSections(layer).length).toBeGreaterThan(0);
    }
  });

  it('premium = execution toolkits; strategy sections are free', () => {
    expect(isPremiumSectionKey('playbooks')).toBe(true);
    expect(isPremiumSectionKey('sops')).toBe(true);
    expect(isPremiumSectionKey('toolkits')).toBe(true);
    expect(isPremiumSectionKey('problem-understanding')).toBe(false);
    expect(isPremiumSectionKey('solution-design')).toBe(false);
    // P4.17: participation is the public good — never paywalled.
    expect(isPremiumSectionKey('settlement-adaptation')).toBe(false);
    expect(isPremiumSectionKey('age-participation')).toBe(false);
    expect(isPremiumSectionKey('appropriate-technology')).toBe(false);
    // Unknown key is not premium (defensive).
    expect(isPremiumSectionKey('does-not-exist')).toBe(false);
  });
});

describe('legacy section_kind → section_key map (lockstep with the migration backfill)', () => {
  it('maps all 7 legacy kinds', () => {
    expect(Object.keys(LEGACY_KIND_TO_SECTION_KEY).sort()).toEqual(
      [...BLUEPRINT_SECTION_KINDS].sort(),
    );
  });

  it('every mapped section_key is a real outline key', () => {
    const outlineKeys = new Set(blueprintOutlineKeys());
    for (const key of Object.values(LEGACY_KIND_TO_SECTION_KEY)) {
      expect(outlineKeys.has(key), key).toBe(true);
    }
  });

  it('the map is injective (no two legacy kinds collide on one key)', () => {
    const values = Object.values(LEGACY_KIND_TO_SECTION_KEY);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe('block kind + status enums', () => {
  it('accepts valid block kinds and rejects others', () => {
    expect(blueprintBlockKind.safeParse('prose').success).toBe(true);
    expect(blueprintBlockKind.safeParse('asset').success).toBe(true);
    expect(blueprintBlockKind.safeParse('reference').success).toBe(true);
    expect(blueprintBlockKind.safeParse('video').success).toBe(false);
  });

  it('accepts valid statuses and rejects others', () => {
    expect(blueprintSectionStatus.safeParse('empty').success).toBe(true);
    expect(blueprintSectionStatus.safeParse('needs_input').success).toBe(true);
    expect(blueprintSectionStatus.safeParse('complete').success).toBe(true);
    expect(blueprintSectionStatus.safeParse('done').success).toBe(false);
  });
});

describe('blueprintSectionUpsertInput (Slice 3 editor)', () => {
  const base = {
    blueprint_content_id: '00000000-0000-0000-0000-000000000001',
    section_key: 'problem-understanding',
  };

  it('accepts a valid prose section and applies defaults', () => {
    const r = blueprintSectionUpsertInput.safeParse({ ...base, body_md: 'The problem…' });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.block_kind).toBe('prose');
      expect(r.data.status).toBe('needs_input');
      expect(r.data.data).toEqual({});
    }
  });

  it('rejects a section_key that is not in the outline', () => {
    expect(blueprintSectionUpsertInput.safeParse({ ...base, section_key: 'made-up' }).success).toBe(
      false,
    );
  });

  it('rejects an invalid status and a non-uuid blueprint id', () => {
    expect(blueprintSectionUpsertInput.safeParse({ ...base, status: 'done' }).success).toBe(false);
    expect(
      blueprintSectionUpsertInput.safeParse({ ...base, blueprint_content_id: 'nope' }).success,
    ).toBe(false);
  });

  it('accepts a reference block carrying data', () => {
    const r = blueprintSectionUpsertInput.safeParse({
      blueprint_content_id: '00000000-0000-0000-0000-000000000002',
      section_key: 'partnerships',
      block_kind: 'reference',
      data: { ref: 'some-ngo-slug' },
      status: 'complete',
    });
    expect(r.success).toBe(true);
  });
});
