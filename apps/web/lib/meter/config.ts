/**
 * Page-class mapping for the meter (plan §5.1).
 *
 * Maps a request pathname → one of six page-classes, or marks it exempt.
 * This is the single source of truth for "what counts": flipping a route's
 * class here changes metering everywhere with no other edits.
 *
 * Pure + synchronous + dependency-light so the edge middleware can call it
 * per request with no cost. The settings-driven `exempt_paths` extend (never
 * shrink) the hard-coded exempt set below.
 */
import type { MeterPageClass } from '@sevapremi/validators';
import { SUPPORTED_LOCALES } from '@sevapremi/i18n';

export type Classification = { exempt: boolean; pageClass: MeterPageClass | null };

// First path segment (locale-stripped) that is always exempt: conversion,
// auth, admin, legal/help, the wall itself, and key marketing surfaces.
// Home ('') is handled separately. Mirrors the plan's exempt list; the
// settings `exempt_paths` can add more at runtime.
const EXEMPT_SEGMENTS = new Set<string>([
  'dashboard',
  'membership',
  'login',
  'join',
  'sign-in',
  'signup',
  'reset-password',
  'welcome',
  'admin',
  'auth',
  'help',
  'legal',
  'privacy',
  'terms',
  'charter',
  'about',
  'crisis',
  'coming-soon',
  'limit-reached',
  // P4.21 shareable deck + pledge pages — a link forwarded on WhatsApp or printed
  // on a slide must never land on the wall.
  'smart-human',
  'smart-manav',
  'pledge',
  'pratigya',
  'smart-manoos',
  'smart-manas',
  'pratidnya',
  'pratigna',
  // P4.22 — the Smart Human campaign landing. Shared on WhatsApp and printed
  // on handouts, so it must never land a first-time visitor on the wall.
  'kids-zero-mobile-phone',
]);

// Detail routes (`/<seg>/<slug>`) by class.
const HUB_SEGMENTS = new Set(['localities', 'tags', 'categories']);
const CONTENT_SEGMENTS = new Set(['problems', 'stories', 'solutions', 'inspiration']);
const ACTION_SEGMENTS = new Set(['action-circles', 'missions', 'local-circles']);
const EVENT_SEGMENTS = new Set(['sneh-milan']);

// List / directory routes (counted as 'directory' whether or not they have
// further path segments like ?page= or /catalogue).
const DIRECTORY_SEGMENTS = new Set([
  'members',
  'solvers',
  'experts',
  'stakeholders',
  'organizations',
  'problem-categories',
  'trending',
  'archive',
]);

const LOCALE_SET = new Set(SUPPORTED_LOCALES as readonly string[]);

/** Strip a leading `/<locale>` and return the remainder path (no leading slash). */
export function stripLocale(pathname: string): string {
  const segs = pathname.split('/').filter(Boolean);
  if (segs.length > 0 && LOCALE_SET.has(segs[0]!)) segs.shift();
  return segs.join('/');
}

function isExemptByPaths(rest: string, exemptPaths: string[]): boolean {
  for (const raw of exemptPaths) {
    const p = raw.replace(/^\/+|\/+$/g, ''); // normalize '/foo/' → 'foo'
    if (p === '') continue; // home handled separately
    if (rest === p || rest.startsWith(`${p}/`)) return true;
  }
  return false;
}

/**
 * Classify a full pathname (may include locale prefix).
 * @param exemptPaths runtime-configurable exempt prefixes from settings.
 */
export function classifyPath(pathname: string, exemptPaths: string[] = []): Classification {
  const rest = stripLocale(pathname);

  // Home — never counted.
  if (rest === '') return { exempt: true, pageClass: null };

  const segs = rest.split('/').filter(Boolean);
  const first = segs[0]!;
  const hasSlug = segs.length >= 2;

  if (EXEMPT_SEGMENTS.has(first) || isExemptByPaths(rest, exemptPaths)) {
    return { exempt: true, pageClass: null };
  }

  if (first === 'u' && hasSlug) return { exempt: false, pageClass: 'profile' };

  if (HUB_SEGMENTS.has(first)) {
    return { exempt: false, pageClass: hasSlug ? 'hub' : 'directory' };
  }
  if (CONTENT_SEGMENTS.has(first)) {
    return { exempt: false, pageClass: hasSlug ? 'content' : 'directory' };
  }
  if (ACTION_SEGMENTS.has(first)) {
    return { exempt: false, pageClass: hasSlug ? 'action' : 'directory' };
  }
  if (EVENT_SEGMENTS.has(first)) {
    return { exempt: false, pageClass: hasSlug ? 'event' : 'directory' };
  }
  if (DIRECTORY_SEGMENTS.has(first)) {
    return { exempt: false, pageClass: 'directory' };
  }

  // Unknown route → not counted (and not exempt-listed). Conservative: a new
  // route only starts metering once it's classified here.
  return { exempt: false, pageClass: null };
}

// Human labels for the wall + dashboard.
export const PAGE_CLASS_LABEL: Record<MeterPageClass, string> = {
  hub: 'place, category & tag pages',
  profile: 'member profiles',
  content: 'problems & stories',
  action: 'action circles & missions',
  event: 'events',
  directory: 'directory pages',
};
