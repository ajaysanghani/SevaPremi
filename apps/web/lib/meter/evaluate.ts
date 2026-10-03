/**
 * Core meter decision — the one function the middleware calls per request.
 *
 * Pure-ish: takes the raw pathname + UA + current cookie strings, reads
 * settings (60s cached), and returns whether to rewrite to the wall and/or
 * stamp a fresh sp_m cookie. NO database, NO next/headers — so it runs in the
 * edge middleware and is unit-testable in isolation.
 */
import type { MeterPageClass } from '@sevapremi/validators';
import { classifyPath } from './config';
import { getMeterSettings } from './settings';
import {
  type MeterState,
  type TierState,
  istDateString,
  packMeter,
  unpackMeter,
  unpackTier,
} from './cookie';

// Verified-crawler + social-unfurler UA allowlist. SEO is non-negotiable
// (CLAUDE.md hard rule 4): these must always see the real page, never the wall.
const BOT_UA =
  /(googlebot|bingbot|slurp|duckduckbot|baiduspider|yandex(bot)?|sogou|exabot|applebot|facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|linkedinbot|pinterest|redditbot|discordbot|embedly|quora link preview|outbrain|vkshare|w3c_validator|google-inspectiontool|googleother|bingpreview|petalbot|semrushbot|ahrefsbot)/i;

export function isVerifiedBot(userAgent: string): boolean {
  return BOT_UA.test(userAgent);
}

export type MeterDecision = {
  rewrite: boolean;
  pageClass: MeterPageClass | null;
  /** New signed sp_m value to set, or undefined to leave the cookie untouched. */
  setMeterCookie?: string;
};

const PASS: MeterDecision = { rewrite: false, pageClass: null };

export async function evaluateMeter(input: {
  pathname: string;
  userAgent: string;
  meterCookie?: string;
  tierCookie?: string;
}): Promise<MeterDecision> {
  const settings = await getMeterSettings();

  // Kill-switch OFF → count nothing, rewrite nothing.
  if (!settings.enabled) return PASS;

  // Verified bots bypass entirely.
  if (isVerifiedBot(input.userAgent)) return PASS;

  const { exempt, pageClass } = classifyPath(input.pathname, settings.exempt_paths);
  if (exempt || !pageClass) return PASS;

  // Tier from signed cookie (absent / tampered → guest).
  const tierState: TierState | null = await unpackTier(input.tierCookie);
  const tier = tierState?.tier ?? 'guest';
  const limits = settings.limits[tier];

  const today = istDateString();
  let state: MeterState | null = await unpackMeter(input.meterCookie);
  if (!state || state.d !== today) state = { d: today, t: 0, c: {} };

  const classCount = state.c[pageClass] ?? 0;
  const overDaily = state.t >= limits.daily;
  const overClass = limits.per_class != null && classCount >= limits.per_class;

  if (overDaily || overClass) {
    // Already at a limit → wall. Do NOT increment further (keeps the tally
    // stable at the cap on refresh); refresh the cookie's date/maxAge only.
    return { rewrite: true, pageClass, setMeterCookie: await packMeter(state) };
  }

  // Under all limits → count this view and pass through.
  state.t += 1;
  state.c[pageClass] = classCount + 1;
  return { rewrite: false, pageClass, setMeterCookie: await packMeter(state) };
}
