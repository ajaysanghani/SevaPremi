import type { PersonaKey } from '@sevapremi/validators';

/**
 * ════════════════════════════════════════════════════════════════════════
 *  STAKEHOLDER ONE-PAGER — content shape.
 * ════════════════════════════════════════════════════════════════════════
 *
 * One typed object per stakeholder lives in ./<slug>.ts. To change the words
 * on a page, edit that file — never the components. The shape is checked at
 * build time, so a broken edit fails CI instead of shipping.
 *
 * Heading convention (same as intro.content.ts): a title is { pre, accent,
 * post } where `accent` renders in the page's accent colour. Leave accent/post
 * as '' for no highlight.
 */

/** Visual accent for a page — also a valid Button + SectionHeader tone. */
export type Accent = 'primary' | 'terracotta' | 'saffron' | 'indigo' | 'success';

/** A heading split for the accent highlight. */
export type AccentTitle = { pre: string; accent: string; post: string };

/** One node of the north-star flow strip (Problem → … → Story). */
export type FlowNode =
  | 'problem'
  | 'ideas'
  | 'template'
  | 'circle'
  | 'stakeholders'
  | 'progress'
  | 'impact'
  | 'story';

/** A titled item with a lucide icon name (see _components/icon.tsx). */
export type IconStep = { title: string; body: string; icon: string };

export type StakeholderPage = {
  /** Identifier — the page URL is /stakeholders/<slug>. */
  slug: string;
  /** Personas this stakeholder maps to (future Smart Visibility). */
  personas: PersonaKey[];
  /** Small label above the headline, e.g. "For NGOs & Nonprofits". */
  eyebrow: string;
  /** lucide icon name shown in the hero. */
  icon: string;
  accent: Accent;
  headline: AccentTitle;
  lede: string;
  seo: { title: string; description: string };
  /** "Why you'll care" — the pain/opportunity for this stakeholder. */
  problem: { title: string; body: string };
  /** "How you take part" — concrete, real actions. */
  participate: { title: string; steps: IconStep[] };
  /** "What you get" — benefit cards. */
  benefits: { title: string; items: IconStep[] };
  /** Which north-star node lights up on this page. */
  flowNode: FlowNode;
  /** Stakeholder-specific reassurance (non-custody, badges, transparency…). */
  proof?: { title: string; body: string };
  /** Related units — rendered as chip links. Hrefs must be real routes. */
  units: { label: string; href: string }[];
  /** Pre-filled WhatsApp message for the personalised CTA. */
  whatsappMessage: string;
  /** Secondary CTA (browse / act) — must resolve to a real route. */
  primaryCta: { label: string; href: string };
  /** Sibling slugs for the cross-link footer. */
  related: string[];
};
