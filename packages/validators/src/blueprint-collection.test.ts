import { describe, it, expect } from 'vitest';
import {
  blueprintCollectionUpsertInput,
  blueprintCollectionItemInput,
} from './blueprint-collection';

describe('blueprintCollectionUpsertInput', () => {
  it('accepts a valid collection', () => {
    const r = blueprintCollectionUpsertInput.safeParse({
      slug: 'monsoon-ready-localities',
      title: 'Monsoon-ready localities',
      status: 'active',
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.position).toBe(0); // default applied
  });

  it('rejects a bad slug (uppercase / spaces / trailing hyphen)', () => {
    for (const bad of ['Monsoon Ready', 'bad-', '-bad', 'a', 'UPPER']) {
      expect(
        blueprintCollectionUpsertInput.safeParse({ slug: bad, title: 'ok title' }).success,
      ).toBe(false);
    }
  });

  it('rejects an out-of-range status', () => {
    expect(
      blueprintCollectionUpsertInput.safeParse({ slug: 'x-y', title: 'ok', status: 'live' })
        .success,
    ).toBe(false);
  });

  it('requires a title', () => {
    expect(blueprintCollectionUpsertInput.safeParse({ slug: 'x-y' }).success).toBe(false);
  });
});

describe('blueprintCollectionItemInput', () => {
  it('accepts a valid uuid + defaults position', () => {
    const r = blueprintCollectionItemInput.safeParse({
      blueprint_content_id: '12345678-1234-1234-1234-123456789abc',
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.position).toBe(0);
  });

  it('rejects a non-uuid', () => {
    expect(blueprintCollectionItemInput.safeParse({ blueprint_content_id: 'nope' }).success).toBe(
      false,
    );
  });
});
