import type { PersonaKey } from '@sevapremi/validators';
import { WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

export type NavStatus = 'live' | 'coming-soon';

/**
 * Icon keys map to a lucide-react icon in the component file. Keeping the
 * key here (rather than the icon itself) keeps this module serialisable.
 */
export type IconKey =
  | 'alertCircle'
  | 'users'
  | 'fileText'
  | 'target'
  | 'bookOpen'
  | 'calendar'
  | 'shieldAlert'
  | 'home'
  | 'search'
  | 'plus'
  | 'settings'
  | 'user'
  | 'shieldCheck'
  | 'mapPin'
  | 'sparkles'
  | 'tag'
  | 'flame'
  | 'lifeBuoy'
  | 'handCoins'
  | 'mail'
  | 'newspaper'
  | 'sprout'
  | 'compass'
  | 'graduationCap';

export type NavEntry = {
  id: string;
  labelKey: string;
  href: string;
  status: NavStatus;
  iconKey: IconKey;
  helpAnchorSlug?: string;
  requiresPersona?: PersonaKey[];
  requiresBadge?: string[];
  /**
   * Priority-navigation bucket. `primary` renders inline in the top bar;
   * `more` collapses into the "More" dropdown below the priority items.
   * Crisis is `primary` but pinned to the end (always visible) — see
   * top-nav-bar.tsx.
   */
  priority?: 'primary' | 'more';
};

/**
 * Top bar ordered around the core loop (P4.0 refocus, 11 Jul 2026):
 *   Problems → Solutions → Action Circles → Members, with Crisis as the
 *   always-on red anchor at the very end.
 *
 * Missions / Stories / Solvers collapse into "More". Parked units
 * (Sneh Milan / Samaj Vikas / Sahayog Bazaar / SevaYatra) are fully hidden from
 * the top bar per the 05 Jul 2026 founder decision (reconfirmed 11 Jul) —
 * footer Discover links only, routes stay live. Solution Blueprints has
 * no entry of its own: the gallery is the Solutions page's hero CTA
 * (11 Jul 2026 addendum, .claude/plans/p4.0-core-loop-refocus.md).
 */
export const NAV_TOP_BAR: NavEntry[] = [
  // ── Core loop ─────────────────────────────────────────────────
  {
    id: 'problems',
    labelKey: 'nav.top.problems',
    href: '/problems',
    status: 'live',
    iconKey: 'alertCircle',
    helpAnchorSlug: 'problem',
    priority: 'primary',
  },
  {
    id: 'solution-marketplace',
    labelKey: 'nav.top.solutions',
    href: '/solution-marketplace',
    status: 'live',
    iconKey: 'sparkles',
    helpAnchorSlug: 'solution',
    priority: 'primary',
  },
  {
    id: 'action-circles',
    labelKey: 'nav.top.actionCircles',
    href: '/action-circles',
    status: 'live',
    iconKey: 'target',
    helpAnchorSlug: 'mission-circle',
    priority: 'primary',
  },
  {
    id: 'members',
    labelKey: 'nav.top.members',
    href: '/members',
    status: 'live',
    iconKey: 'users',
    priority: 'primary',
  },
  // ── More: secondary surfaces ──────────────────────────────────
  {
    id: 'missions',
    labelKey: 'nav.top.missions',
    href: '/missions',
    status: 'live',
    iconKey: 'flame',
    helpAnchorSlug: 'mission',
    priority: 'more',
  },
  {
    id: 'stories',
    labelKey: 'nav.top.stories',
    href: '/stories',
    status: 'live',
    iconKey: 'bookOpen',
    priority: 'more',
  },
  {
    id: 'solvers',
    labelKey: 'nav.top.solvers',
    href: '/solvers',
    status: 'live',
    iconKey: 'users',
    helpAnchorSlug: 'solver',
    priority: 'more',
  },
  // ── Always-on (pinned, always visible) ────────────────────────
  {
    id: 'crisis',
    labelKey: 'nav.top.crisis',
    href: '/crisis',
    status: 'live',
    iconKey: 'shieldAlert',
    priority: 'primary',
  },
];

/**
 * Mobile bottom-bar tabs. Five fixed slots, persistent across routes.
 */
export type BottomTabId = 'home' | 'search' | 'new' | 'settings' | 'profile';

export type BottomTab = {
  id: BottomTabId;
  labelKey: string;
  iconKey: IconKey;
  /**
   * If `href`, the tab is a link. If omitted, the tab opens a sheet
   * (handled by mobile-bottom-bar.tsx).
   */
  href?: string;
};

export const BOTTOM_TABS: BottomTab[] = [
  { id: 'home', labelKey: 'nav.tab.home', iconKey: 'home', href: '/' },
  { id: 'search', labelKey: 'nav.tab.search', iconKey: 'search' },
  { id: 'new', labelKey: 'nav.tab.new', iconKey: 'plus', href: '/problems/new' },
  { id: 'settings', labelKey: 'nav.tab.settings', iconKey: 'settings' },
  { id: 'profile', labelKey: 'nav.tab.profile', iconKey: 'user' },
];

/**
 * Footer columns (P2.13). Absorbs every old side-rail entry that did not
 * make it into the top bar. Crisis lives in both the top bar and the
 * Help column for SOS muscle memory.
 */
export type FooterLink =
  | { kind: 'internal'; key: string; href: string }
  | { kind: 'external'; key: string; href: string }
  | { kind: 'mailto'; key: string; address: string };

export type FooterColumnId = 'discover' | 'take-action' | 'about' | 'help' | 'legal';

export type FooterColumn = {
  id: FooterColumnId;
  titleKey: string;
  links: FooterLink[];
};

const CONTACT_EMAIL = 'info@sevapremi.org';

export const FOOTER_GROUPS: FooterColumn[] = [
  {
    id: 'discover',
    titleKey: 'footer.col.discover',
    links: [
      { kind: 'internal', key: 'browseProblems', href: '/problems' },
      { kind: 'internal', key: 'solutionBlueprints', href: '/solution-blueprints' },
      { kind: 'internal', key: 'solvers', href: '/solvers' },
      { kind: 'internal', key: 'browseLocalities', href: '/localities' },
      { kind: 'internal', key: 'tags', href: '/tags' },
      { kind: 'internal', key: 'inspirations', href: '/inspiration' },
      { kind: 'internal', key: 'trending', href: '/trending' },
      { kind: 'internal', key: 'sevaMilan', href: '/sneh-milan' },
      { kind: 'internal', key: 'swaVikas', href: '/samaj-vikas' },
      { kind: 'internal', key: 'sevashop', href: '/sahayog-bazaar' },
      { kind: 'internal', key: 'sevaYatra', href: '/seva-yatra' },
    ],
  },
  {
    id: 'take-action',
    titleKey: 'footer.col.takeAction',
    links: [
      { kind: 'internal', key: 'cocreationHub', href: '/cocreation-hub' },
      { kind: 'internal', key: 'becomeSaathi', href: '/be-a-sevapremi-saathi' },
      { kind: 'internal', key: 'pledgeFunding', href: '/funding' },
      { kind: 'internal', key: 'localityDigest', href: '/locality-digest' },
      { kind: 'external', key: 'whatsApp', href: WHATSAPP_COMMUNITY_URL },
    ],
  },
  {
    id: 'about',
    titleKey: 'footer.col.about',
    links: [
      { kind: 'internal', key: 'about', href: '/about' },
      { kind: 'internal', key: 'charter', href: '/charter' },
      { kind: 'internal', key: 'whyJoin', href: '/be-a-sevapremi' },
      { kind: 'internal', key: 'whatsNew', href: '/whats-new' },
    ],
  },
  {
    id: 'help',
    titleKey: 'footer.col.help',
    links: [
      { kind: 'internal', key: 'helpCentre', href: '/help' },
      { kind: 'internal', key: 'glossary', href: '/help/glossary' },
      { kind: 'internal', key: 'crisis', href: '/crisis' },
      { kind: 'internal', key: 'featureRequests', href: '/help/feature-requests' },
      { kind: 'mailto', key: 'contact', address: CONTACT_EMAIL },
    ],
  },
  {
    id: 'legal',
    titleKey: 'footer.col.legal',
    links: [
      { kind: 'internal', key: 'privacy', href: '/privacy' },
      { kind: 'internal', key: 'terms', href: '/terms' },
    ],
  },
];

/**
 * Admin/verifier entries — rendered inside the Profile sheet, gated by badge.
 */
export const NAV_ADMIN: NavEntry[] = [
  {
    id: 'editorial-inbox',
    labelKey: 'nav.entry.editorialInbox',
    href: '/admin/inbox',
    status: 'live',
    iconKey: 'shieldCheck',
    requiresBadge: ['editorial'],
  },
];

/** Flat list of every entry — used by hygiene tests. */
export function allEntries(): NavEntry[] {
  return [...NAV_TOP_BAR, ...NAV_ADMIN];
}
