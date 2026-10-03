import { describe, it, expect } from 'vitest';
import {
  istDateString,
  packMeter,
  unpackMeter,
  packTier,
  unpackTier,
  type MeterState,
} from './cookie';

describe('istDateString', () => {
  it('formats YYYY-MM-DD', () => {
    expect(istDateString(Date.UTC(2026, 5, 11, 12, 0, 0))).toBe('2026-06-11');
  });
  it('rolls to the next day after IST midnight (18:30 UTC)', () => {
    // 18:29 UTC = 23:59 IST → still the 11th
    expect(istDateString(Date.UTC(2026, 5, 11, 18, 29, 0))).toBe('2026-06-11');
    // 18:30 UTC = 00:00 IST → the 12th
    expect(istDateString(Date.UTC(2026, 5, 11, 18, 30, 0))).toBe('2026-06-12');
  });
});

describe('signed meter cookie round-trip', () => {
  it('packs and unpacks faithfully', async () => {
    const state: MeterState = { d: '2026-06-11', t: 4, c: { hub: 3, profile: 1 } };
    const packed = await packMeter(state);
    expect(packed).toContain('.');
    const back = await unpackMeter(packed);
    expect(back).toEqual(state);
  });

  it('rejects a tampered payload', async () => {
    const packed = await packMeter({ d: '2026-06-11', t: 1, c: { hub: 1 } });
    const [payload, sig] = packed.split('.');
    // Flip the payload but keep the old signature.
    const tampered = `${payload}x.${sig}`;
    expect(await unpackMeter(tampered)).toBeNull();
  });

  it('rejects malformed input', async () => {
    expect(await unpackMeter(undefined)).toBeNull();
    expect(await unpackMeter('')).toBeNull();
    expect(await unpackMeter('nodot')).toBeNull();
  });
});

describe('signed tier cookie round-trip', () => {
  it('packs and unpacks', async () => {
    const packed = await packTier({ tier: 'paid', ts: 1_700_000_000_000 });
    expect(await unpackTier(packed)).toEqual({ tier: 'paid', ts: 1_700_000_000_000 });
  });
});
