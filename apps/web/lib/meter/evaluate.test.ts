import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { MeterSettings } from '@sevapremi/validators';

// Mock settings so evaluateMeter never hits the network.
const settings: MeterSettings = {
  enabled: true,
  limits: {
    guest: { daily: 10, per_class: 3 },
    registered: { daily: 20, per_class: 5 },
    paid: { daily: 100, per_class: null },
  },
  page_classes: ['hub', 'profile', 'content', 'action', 'event', 'directory'],
  exempt_paths: ['/', '/dashboard', '/membership', '/admin', '/login', '/help'],
};

vi.mock('./settings', () => ({
  getMeterSettings: vi.fn(async () => settings),
}));

import { evaluateMeter, isVerifiedBot } from './evaluate';
import { packMeter, unpackMeter, istDateString } from './cookie';

beforeEach(() => {
  settings.enabled = true;
});

const UA = 'Mozilla/5.0 (human)';

describe('isVerifiedBot', () => {
  it('matches known crawlers + unfurlers', () => {
    expect(isVerifiedBot('Googlebot/2.1')).toBe(true);
    expect(isVerifiedBot('WhatsApp/2.23')).toBe(true);
    expect(isVerifiedBot('facebookexternalhit/1.1')).toBe(true);
    expect(isVerifiedBot('Twitterbot/1.0')).toBe(true);
  });
  it('does not match a normal browser', () => {
    expect(isVerifiedBot(UA)).toBe(false);
  });
});

describe('evaluateMeter', () => {
  it('does nothing when disabled', async () => {
    settings.enabled = false;
    const d = await evaluateMeter({ pathname: '/en/tags/water', userAgent: UA });
    expect(d).toEqual({ rewrite: false, pageClass: null });
  });

  it('bypasses verified bots', async () => {
    const d = await evaluateMeter({ pathname: '/en/tags/water', userAgent: 'Googlebot/2.1' });
    expect(d.rewrite).toBe(false);
    expect(d.setMeterCookie).toBeUndefined();
  });

  it('does not count exempt routes', async () => {
    const d = await evaluateMeter({ pathname: '/en/dashboard', userAgent: UA });
    expect(d.setMeterCookie).toBeUndefined();
  });

  it('counts a first hub view (guest) and stamps the cookie', async () => {
    const d = await evaluateMeter({ pathname: '/en/tags/water', userAgent: UA });
    expect(d.rewrite).toBe(false);
    expect(d.setMeterCookie).toBeDefined();
    const state = await unpackMeter(d.setMeterCookie);
    expect(state).toMatchObject({ t: 1, c: { hub: 1 } });
  });

  it('walls the 4th hub view for a guest (per-class cap 3)', async () => {
    const today = istDateString();
    const cookie = await packMeter({ d: today, t: 3, c: { hub: 3 } });
    const d = await evaluateMeter({
      pathname: '/en/tags/water',
      userAgent: UA,
      meterCookie: cookie,
    });
    expect(d.rewrite).toBe(true);
    expect(d.pageClass).toBe('hub');
    // Tally is not pushed past the cap on the wall.
    const state = await unpackMeter(d.setMeterCookie);
    expect(state).toMatchObject({ t: 3, c: { hub: 3 } });
  });

  it('walls on the daily total even when a class is under its cap', async () => {
    const today = istDateString();
    // Guest daily total = 10; spread across classes so no single class is capped.
    const cookie = await packMeter({
      d: today,
      t: 10,
      c: { hub: 2, profile: 3, content: 3, action: 2 },
    });
    const d = await evaluateMeter({
      pathname: '/en/events/x'.replace('events', 'sneh-milan'),
      userAgent: UA,
      meterCookie: cookie,
    });
    expect(d.rewrite).toBe(true);
  });

  it('resets the tally when the cookie is from a previous day', async () => {
    const cookie = await packMeter({ d: '2000-01-01', t: 9, c: { hub: 3 } });
    const d = await evaluateMeter({
      pathname: '/en/tags/water',
      userAgent: UA,
      meterCookie: cookie,
    });
    expect(d.rewrite).toBe(false);
    const state = await unpackMeter(d.setMeterCookie);
    expect(state).toMatchObject({ d: istDateString(), t: 1, c: { hub: 1 } });
  });
});
