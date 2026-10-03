import { describe, it, expect } from 'vitest';
import {
  parsePurposeData,
  purposeSectionHasContent,
  purposeSectionVisibleToVisitors,
  derivePurposeStatus,
} from './purpose';

describe('parsePurposeData', () => {
  it('parses a valid payload and defaults visibility', () => {
    const d = parsePurposeData({ values: { core_values: ['Seva'] } });
    expect(d.values?.core_values).toEqual(['Seva']);
    expect(d.visibility).toEqual({});
  });

  it('degrades an invalid payload to empty instead of throwing', () => {
    expect(parsePurposeData({ rogue_key: true })).toEqual({ visibility: {} });
    expect(parsePurposeData(null)).toEqual({ visibility: {} });
    expect(parsePurposeData('garbage')).toEqual({ visibility: {} });
  });
});

describe('purposeSectionHasContent', () => {
  it('is false for a missing or all-empty section', () => {
    expect(purposeSectionHasContent(parsePurposeData({}), 'values')).toBe(false);
    expect(
      purposeSectionHasContent(
        parsePurposeData({ identity_extras: { life_purpose: '   ' } }),
        'identity_extras',
      ),
    ).toBe(false);
    expect(
      purposeSectionHasContent(parsePurposeData({ values: { core_values: [] } }), 'values'),
    ).toBe(false);
  });

  it('is true when any field has a value — strings, lists, people objects', () => {
    expect(
      purposeSectionHasContent(
        parsePurposeData({ identity_extras: { occupation: 'Teacher' } }),
        'identity_extras',
      ),
    ).toBe(true);
    expect(
      purposeSectionHasContent(
        parsePurposeData({ inspirations: { people: [{ name: 'Rajendra Singh' }] } }),
        'inspirations',
      ),
    ).toBe(true);
  });
});

describe('visibility + status derivation (the ADR 018 privacy contract)', () => {
  const filledPrivate = parsePurposeData({
    values: { core_values: ['Seva'] },
    visibility: { values: 'private' },
  });
  const filledPublic = parsePurposeData({
    values: { core_values: ['Seva'] },
    visibility: { values: 'public' },
  });
  const emptyButToggled = parsePurposeData({ visibility: { values: 'public' } });

  it('a private or untoggled section is never visitor-visible', () => {
    expect(purposeSectionVisibleToVisitors(filledPrivate, 'values')).toBe(false);
    expect(
      purposeSectionVisibleToVisitors(parsePurposeData({ values: { habits: ['Walk'] } }), 'values'),
    ).toBe(false);
  });

  it('a public non-empty section is visitor-visible', () => {
    expect(purposeSectionVisibleToVisitors(filledPublic, 'values')).toBe(true);
  });

  it('derives listed only when ≥1 section is public AND non-empty', () => {
    expect(derivePurposeStatus(filledPublic)).toBe('listed');
    expect(derivePurposeStatus(filledPrivate)).toBe('draft');
    expect(derivePurposeStatus(emptyButToggled)).toBe('draft');
    expect(derivePurposeStatus(parsePurposeData({}))).toBe('draft');
  });

  it('reuse-section render toggles alone never list the row', () => {
    expect(
      derivePurposeStatus(parsePurposeData({ visibility: { contribution_section: 'public' } })),
    ).toBe('draft');
  });
});
