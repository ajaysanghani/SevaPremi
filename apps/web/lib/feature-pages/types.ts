import type { PersonaKey } from '@sevapremi/validators';

/**
 * Copy for one static feature page, rendered by components/feature-page.tsx.
 * Every href must be a live internal page (scripts/smoke.mjs checks them).
 */

export type FeatureLink = { label: string; href: string };

export type FeatureAction =
  | { kind: 'internal'; label: string; href: string }
  | { kind: 'whatsapp'; label: string; message: string }
  | { kind: 'email'; label: string; subject: string; body?: string }
  | { kind: 'community'; label: string }
  | { kind: 'tel'; label: string; number: string };

export type FeatureItem = {
  title: string;
  body: string;
  href?: string;
  /** Small tag shown before the title, e.g. "Example" or "Live". */
  badge?: string;
};

export type Helpline = { number: string; label: string; note?: string };

/** Custom renderers a section can opt into instead of (or after) its items. */
export type FeatureSlot =
  | { kind: 'regions' }
  | { kind: 'helplines'; lines: Helpline[]; lastChecked: string };

export type FeatureSection = {
  /** Anchor id, unique on the page. */
  id: string;
  title: string;
  body?: string[];
  items?: FeatureItem[];
  bullets?: string[];
  slot?: FeatureSlot;
  links?: FeatureLink[];
};

export type FeaturePageContent = {
  path: string;
  /** Short name for breadcrumbs and the locality band. */
  name: string;
  seo: { title: string; description: string };
  /** False only for /login. */
  indexed: boolean;
  h1: string;
  promise: string;
  ctas: [FeatureAction, FeatureAction];
  problem?: { title: string; body: string[] };
  steps?: { title: string; items: { title: string; body: string }[] };
  sections: FeatureSection[];
  personas: { key: PersonaKey; role: string }[];
  /** The honest answer to "Can I use this today?", then three live pages to start from. */
  today: { answer: string[]; links: (FeatureLink & { body: string })[] };
  faqs: { q: string; a: string }[];
  siblings: (FeatureLink & { body: string })[];
  /** The "Bring it to your locality" band. Omit to hide it. */
  waitlist?: { topic: string; label: string; title?: string; body?: string };
};
