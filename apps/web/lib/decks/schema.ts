import type { PersonaKey } from '@sevapremi/validators';
import type { PageLanguage, PageLanguageTag } from '@/lib/page-language';

/**
 * ════════════════════════════════════════════════════════════════════════
 *  DECK PAGE — content shape (P4.21).
 * ════════════════════════════════════════════════════════════════════════
 *
 * One typed object per language lives in the route's `content.ts`
 * (/smart-human, /smart-manav, /smart-manoos, /smart-manas). EN and HI come
 * from a source deck: every slide is one entry in `sections`, in slide order,
 * copied from `content/decks/pocket-superpower/<lang>/extracted.json` (written
 * by `pnpm decks:build`). MR and GU have no deck — they are web-only
 * translations of the English page (`source.kind === 'translation'`). Numbers
 * and sources are verbatim — never paraphrased.
 *
 * lib/decks/deck-content.test.ts pins every language to the same section kinds
 * in the same order, the pptx-sourced ones to the slide count of their .pptx,
 * and the translations to the English page's shape and numbers.
 */

export type DeckSlug = 'smart-human' | 'smart-manav' | 'smart-manoos' | 'smart-manas';
export type PledgeSlug = 'pledge' | 'pratigya' | 'pratidnya' | 'pratigna';

/** Copy for the language switcher (plan §3S.7) — the links themselves come from lib/page-language.ts. */
export type LanguageSwitchCopy = { label: string };

type SectionBase = {
  /** 1-based slide number in the source deck. */
  n: number;
  title: string;
  lead?: string;
  /** The slide's own "Sources:" / "Framework:" line, verbatim. */
  sources?: string;
  /** A short label above the title, e.g. "For parents". */
  eyebrow?: string;
  /** The slide's closing line. */
  closing?: string;
  /**
   * True only for a section added directly to the page that is NOT sourced
   * from the 31-slide deck.pptx. Excluded from pptx-parity checks in
   * deck-content.test.ts; renders without a "Slide N" label (its `eyebrow`
   * carries the badge instead) and is never counted in the hero's slide
   * count. `n` continues past 31 so `sectionId()` stays collision-free.
   */
  extension?: true;
  /** One in-app link under the slide, e.g. to a Solution Blueprint. Extension sections only. */
  link?: { href: string; label: string };
};

export type Helpline = {
  name: string;
  detail: string;
  /** Tappable numbers — `tel` is digits with country code, or a short code. */
  phones: { label: string; tel: string }[];
  email?: string;
};

export type DeckSection =
  | (SectionBase & { kind: 'title'; question: string; audience: string; tagline: string })
  | (SectionBase & {
      kind: 'stats';
      stats: { value: string; label: string }[];
      note?: string;
      callouts?: string[];
      /** e.g. slide 13's IAP limits box. */
      box?: { title: string; items: string[] };
    })
  | (SectionBase & {
      kind: 'ladder';
      steps: { label: string; text: string }[];
      /** Slide 16's bottom/top labels. */
      ends?: { low: string; high: string };
      /** Dated facts shown under the steps. */
      callouts?: string[];
    })
  | (SectionBase & {
      kind: 'cards';
      items: { title: string; body?: string }[];
      /** Numbered (default) or a flow where each step leads to the next. */
      style?: 'numbered' | 'flow';
      note?: string;
    })
  | (SectionBase & {
      kind: 'columns';
      columns: { title: string; items: string[] }[];
    })
  | (SectionBase & {
      kind: 'spirals';
      spirals: { direction: 'down' | 'up'; title: string; steps: string[] }[];
    })
  | (SectionBase & {
      kind: 'rows';
      headers: { from: string; to: string };
      rows: { label: string; from: string; to: string }[];
    })
  | (SectionBase & {
      kind: 'pair';
      /** Word between the two panels, e.g. "vs". Omit for side-by-side. */
      joiner?: string;
      panels: { title: string; subtitle?: string; lines: string[] }[];
    })
  | (SectionBase & { kind: 'days'; days: { label: string; text: string }[] })
  | (SectionBase & { kind: 'quote'; lines: string[] })
  | (SectionBase & { kind: 'actions'; caution: string; items: string[] })
  | (SectionBase & {
      kind: 'pledge';
      pledgeLabel: string;
      pledgeText: string;
      stepsTitle: string;
      steps: string[];
      unitNote: string;
      ctaLabel: string;
    })
  | (SectionBase & {
      kind: 'helplines';
      services: Helpline[];
      whenTitle: string;
      when: string[];
      verifyNote: string;
    })
  | (SectionBase & { kind: 'references'; items: string[] });

export type DeckSectionKind = DeckSection['kind'];

export type DeckPage = {
  slug: DeckSlug;
  /** Route path, no locale prefix. */
  path: `/${DeckSlug}`;
  lang: PageLanguage;
  /** BCP-47 language tag for JSON-LD `inLanguage`. */
  languageTag: PageLanguageTag;
  /**
   * Where the words come from. `pptx`: a source deck, checked against
   * extract.mjs. `translation`: a web-only translation of the English page —
   * there is no deck in this language, so nothing to extract.
   */
  source: { kind: 'pptx'; deck: string } | { kind: 'translation'; from: 'en' };
  personas: PersonaKey[];
  /** Public folder for this language's generated assets (qr.png, and og.png for pptx decks). */
  assetBase: string;
  /** Root-relative 1200×630 OG image. Translations reuse the English deck's og.png. */
  ogImage: string;
  /** This language's pledge page. */
  pledgePath: `/${PledgeSlug}`;

  seo: { title: string; description: string; keywords: string[] };

  /** `eyebrow` receives the slide count, so it never drifts from the deck. */
  hero: {
    eyebrow: (slides: number) => string;
    startLabel: string;
    /** Translations only: says plainly that this page is translated from the English talk. */
    translationNote?: string;
  };

  languageSwitch: LanguageSwitchCopy;

  /**
   * Shown directly under the hero: this page is for adults (18+), and
   * under-18s are sent to the Kids Zero Mobile Phone page instead (P4.23).
   */
  ageNotice?: { text: string; linkLabel: string; href: '/kids-zero-mobile-phone' };

  /** Sticky table of contents — each chapter jumps to its first slide. */
  toc: { label: string; chapters: { label: string; from: number }[] };

  /** Prefix for the small slide-number label, e.g. Slide → Slide 12. */
  slideLabel: string;

  /** Slides 1–31, in order, optionally followed by web-only `extension` sections. */
  sections: DeckSection[];

  share: {
    title: string;
    lead: string;
    /** Prefilled WhatsApp text; the ?ref=whatsapp URL is appended. */
    whatsappText: string;
    whatsappLabel: string;
    copyLabel: string;
    copiedLabel: string;
    qrTitle: string;
    qrLead: string;
    qrAlt: string;
  };
};

/** Section id used by the TOC and the Start link. */
export const sectionId = (n: number) => `slide-${n}`;

/** The section of a given kind — e.g. slide 27's pledge, which the pledge pages reuse. */
export function deckSection<K extends DeckSectionKind>(
  deck: Pick<DeckPage, 'sections'>,
  kind: K,
): Extract<DeckSection, { kind: K }> {
  const found = deck.sections.find((s) => s.kind === kind);
  if (!found) throw new Error(`deck has no "${kind}" section`);
  return found as Extract<DeckSection, { kind: K }>;
}

/**
 * ════════════════════════════════════════════════════════════════════════
 *  PLEDGE PAGE — content shape (/pledge EN, /pratigya HI, /pratidnya MR, /pratigna GU).
 * ════════════════════════════════════════════════════════════════════════
 *
 * The pledge wording, steps, unit note and source line come from the deck's
 * slide 27 section, so the deck and the pledge page cannot drift apart.
 * v1 has no database: taking the pledge opens WhatsApp (plan §3S.6).
 */
export type PledgePage = {
  slug: PledgeSlug;
  path: `/${PledgeSlug}`;
  lang: PageLanguage;
  languageTag: PageLanguageTag;
  personas: PersonaKey[];
  /** Deck page in the same language. */
  deckPath: `/${DeckSlug}`;
  /** Root-relative 1200×630 OG image (the deck's og.png). */
  ogImage: string;

  seo: { title: string; description: string; keywords: string[] };
  languageSwitch: LanguageSwitchCopy;

  hero: { eyebrow: string; title: string; lead: string };
  pledge: Extract<DeckSection, { kind: 'pledge' }>;

  take: {
    title: string;
    lead: string;
    label: string;
    /** WhatsApp message: intro line, the pledge in quotes, then blanks to fill. */
    messageIntro: string;
    nameField: string;
    unitField: string;
    /** Shown under the button: who reads the message, and the under-18 line. */
    notice: string;
  };

  invite: {
    title: string;
    lead: string;
    label: string;
    /** Prefilled share text; the ?ref=pledge_invite URL is appended. */
    whatsappText: string;
    copyLabel: string;
    copiedLabel: string;
  };

  deckLink: { lead: string; label: string };
};
