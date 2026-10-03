import { describe, it, expect } from 'vitest';
import { createStoryInput } from './c4-content';

const UUID = '10000000-0000-0000-0000-000000000001';
const SHORT_BODY = 'x'.repeat(49); // one under the 50-char minimum
const LONG_BODY = 'x'.repeat(50); // exactly at minimum — valid

describe('createStoryInput', () => {
  it('U1: accepts minimal valid input', () => {
    expect(
      createStoryInput.safeParse({
        title: 'How we fixed the drain',
        bodyMd: LONG_BODY,
        kind: 'success',
      }).success,
    ).toBe(true);
  });

  it('U2: accepts all three kind values', () => {
    for (const kind of ['success', 'failure', 'interim']) {
      expect(
        createStoryInput.safeParse({ title: 'Title here', bodyMd: LONG_BODY, kind }).success,
      ).toBe(true);
    }
  });

  it('U3: rejects title under 5 characters', () => {
    expect(
      createStoryInput.safeParse({ title: 'Hi', bodyMd: LONG_BODY, kind: 'success' }).success,
    ).toBe(false);
  });

  it('U4: rejects body under 50 characters', () => {
    expect(
      createStoryInput.safeParse({ title: 'Valid title', bodyMd: SHORT_BODY, kind: 'success' })
        .success,
    ).toBe(false);
  });

  it('U5: rejects unknown kind', () => {
    expect(
      createStoryInput.safeParse({ title: 'Valid title', bodyMd: LONG_BODY, kind: 'unknown' })
        .success,
    ).toBe(false);
  });

  it('U6: accepts valid UUID localityId', () => {
    expect(
      createStoryInput.safeParse({
        title: 'Valid title',
        bodyMd: LONG_BODY,
        kind: 'success',
        localityId: UUID,
      }).success,
    ).toBe(true);
  });

  it('U7: accepts empty string localityId (treated as no locality)', () => {
    expect(
      createStoryInput.safeParse({
        title: 'Valid title',
        bodyMd: LONG_BODY,
        kind: 'success',
        localityId: '',
      }).success,
    ).toBe(true);
  });

  it('U8: rejects malformed localityId', () => {
    expect(
      createStoryInput.safeParse({
        title: 'Valid title',
        bodyMd: LONG_BODY,
        kind: 'success',
        localityId: 'not-a-uuid',
      }).success,
    ).toBe(false);
  });
});
