import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { smartHuman } from '@/app/[locale]/smart-human/content';
import { smartManav } from '@/app/[locale]/smart-manav/content';
import { smartManoos } from '@/app/[locale]/smart-manoos/content';
import { smartManas } from '@/app/[locale]/smart-manas/content';
import { pledgePage } from '@/app/[locale]/pledge/content';
import { pratigyaPage } from '@/app/[locale]/pratigya/content';
import { pratidnyaPage } from '@/app/[locale]/pratidnya/content';
import { pratignaPage } from '@/app/[locale]/pratigna/content';
import { deckSection, type DeckPage, type DeckSection } from './schema';
import { deckSeo, pledgeSeo, shareUrl, translatedPageMetadata } from './meta';
import { pledgeInviteHref, pledgeMessage, pledgeTakeHref } from './pledge';
import { SITE_URL } from '@/lib/seo/canonical';
import { PAGE_LANGUAGE_META, groupPages, pageLanguageGroupFor } from '@/lib/page-language';

const REPO_ROOT = path.resolve(__dirname, '../../../..');
const PUBLIC_ROOT = path.resolve(__dirname, '../../public');
const PUBLIC_DECKS = path.join(PUBLIC_ROOT, 'decks/pocket-superpower');

type ExtractedSlide = { n: number; text: string[]; notes: string[] };

// Run the real extraction script against the source .pptx files, so content.ts
// is checked against the deck, not against a copy of it.
const extracted = JSON.parse(
  execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts/decks/extract.mjs'), '--stdout'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  }),
) as Record<string, ExtractedSlide[]>;

const ALL_DECKS: DeckPage[] = [smartHuman, smartManav, smartManoos, smartManas];
const byLang = (decks: DeckPage[]) => decks.map((d) => [d.lang, d] as const);

// Pages with a source .pptx — checked against extract.mjs.
const DECKS = ALL_DECKS.flatMap((deck) =>
  deck.source.kind === 'pptx' ? [[deck.lang, deck, deck.source.deck] as const] : [],
);

// Web-only translations of the English page — there is no deck, so nothing to
// extract. Checked against the English page instead.
const TRANSLATIONS = byLang(ALL_DECKS.filter((deck) => deck.source.kind === 'translation'));

// A slide paragraph that is the slide's source line (kept as small text on the page).
const SOURCE_LINE =
  /^(Sources?:|Framework:|Evidence:|Design patterns:|Design principle:|Mechanic adapted|स्रोत:|ढाँचा:|प्रमाण:|डिज़ाइन पैटर्न:|डिज़ाइन सिद्धांत:|तंत्र )/;

const kinds = (deck: DeckPage) => deck.sections.map((s) => s.kind);

/** Array lengths and object keys of a value, recursively — its shape without the words. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, shape(v)]),
    );
  }
  return typeof value;
}

/**
 * Every number written in digits (1,460 · 1.5 · 99.4 · +919480829675), sorted.
 * One exemption: the English name "10-Person Pledge" is a name, not a figure —
 * every translation spells it as a word (दस / दहा / દસ), as the Hindi deck does.
 */
const numbersIn = (value: unknown) =>
  (
    JSON.stringify(value)
      .replaceAll('10-Person Pledge', 'Pledge')
      .match(/\d+(?:[.,]\d+)*/g) ?? []
  ).sort();

const english = (section: DeckSection) => smartHuman.sections.find((s) => s.n === section.n)!;

describe('deck content — every language', () => {
  it('EN and HI come from a .pptx; MR and GU are web-only translations', () => {
    expect(DECKS.map(([lang]) => lang)).toEqual(['en', 'hi']);
    expect(TRANSLATIONS.map(([lang]) => lang)).toEqual(['mr', 'gu']);
  });

  it.each(byLang(ALL_DECKS))(
    '%s: same section count, kinds, slide numbers and extension flags as English, in order',
    (_, deck) => {
      expect(deck.sections).toHaveLength(smartHuman.sections.length);
      expect(kinds(deck)).toEqual(kinds(smartHuman));
      expect(deck.sections.map((s) => [s.n, Boolean(s.extension)])).toEqual(
        smartHuman.sections.map((s) => [s.n, Boolean(s.extension)]),
      );
    },
  );

  it.each(byLang(ALL_DECKS))('%s: seven action items', (_, deck) => {
    expect(deckSection(deck, 'actions').items).toHaveLength(7);
  });

  it.each(byLang(ALL_DECKS))(
    '%s: extension sections are honest and structurally sound',
    (_, deck) => {
      for (const s of deck.sections.filter((s) => s.extension)) {
        expect(s.n, `extension slide ${s.n} n must continue after the real deck`).toBeGreaterThan(
          31,
        );
        expect(s.title.trim().length).toBeGreaterThan(0);
        expect(s.eyebrow, `extension slide ${s.n} needs a non-"Slide N" badge`).toBeTruthy();
        expect(s.eyebrow).not.toMatch(/^(Slide|स्लाइड|સ્લાઇડ)\s/);
      }
    },
  );

  it.each(byLang(ALL_DECKS))('%s: presenter-only text never reaches the page', (_, deck) => {
    const text = JSON.stringify(deck.sections);
    expect(text).not.toMatch(/Worth sharing|पसंद आया\? आगे भेजो|verify the story|कहानी पहले जाँच/);
    expect(text).not.toMatch(/24×7|24x7|QR \/ LINK/i);
    // Helplines: no hours or weekdays in any language — the deck says verify before distributing.
    const helplines = JSON.stringify(deckSection(deck, 'helplines'));
    expect(helplines).not.toMatch(
      /\d{1,2}(:\d{2})?\s?(am|pm)\b|\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)(day)?\b|24\s?(hours|घंटे|तास|કલાક)/i,
    );
    expect(helplines).not.toMatch(
      /बजे|वाजता|सकाळी|संध्याकाळी|सोमवार|मंगळवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार|વાગ્યે|વાગ્યા|સવારે|સાંજે|સોમવાર|મંગળવાર|બુધવાર|ગુરુવાર|શુક્રવાર|શનિવાર|રવિવાર/,
    );
  });

  it.each(byLang(ALL_DECKS))(
    '%s: an 18+ page — the under-18 notice sends children to Kids Zero Mobile Phone',
    (_, deck) => {
      expect(deck.ageNotice?.href).toBe('/kids-zero-mobile-phone');
      expect(deck.ageNotice?.text).toContain('18');
      expect(deck.ageNotice?.linkLabel.trim()).toBeTruthy();
      const { audience } = deckSection(deck, 'title');
      expect(audience).toContain('18');
      expect(`${audience} ${deck.seo.description}`).not.toMatch(/\b12\b|\b21\b/);
    },
  );

  it.each(byLang(ALL_DECKS))(
    '%s: slide links are in-app, only on extension slides, and the same in every language',
    (_, deck) => {
      for (const s of deck.sections.filter((s) => s.link)) {
        expect(s.extension, `slide ${s.n} link`).toBe(true);
        expect(s.link!.href).toMatch(/^\/[a-z0-9/-]+$/);
        expect(s.link!.label.trim()).toBeTruthy();
      }
      const hrefs = (d: DeckPage) => d.sections.map((s) => s.link?.href ?? null);
      expect(hrefs(deck)).toEqual(hrefs(smartHuman));
    },
  );

  it.each(byLang(ALL_DECKS))(
    '%s: every named claim on the new adult slides carries a dated source',
    (_, deck) => {
      for (const n of [33, 34, 36]) {
        const s = deck.sections.find((x) => x.n === n)!;
        expect(s.sources, `slide ${n} sources`).toMatch(/2026/);
      }
    },
  );

  it.each(byLang(ALL_DECKS))('%s: TOC chapters point at real sections, in order', (_, deck) => {
    const ns = new Set(deck.sections.map((s) => s.n));
    const froms = deck.toc.chapters.map((c) => c.from);
    for (const from of froms) expect(ns.has(from)).toBe(true);
    expect([...froms].sort((a, b) => a - b)).toEqual(froms);
    expect(froms).toEqual(smartHuman.toc.chapters.map((c) => c.from));
  });

  describe('what the phone takes (P4.25)', () => {
    const slide = (deck: DeckPage, n: number) => deck.sections.find((s) => s.n === n)!;

    it.each(byLang(ALL_DECKS))(
      '%s: slide 41 is an 8-row rows slide with a dated source',
      (_, deck) => {
        const s = slide(deck, 41);
        expect(s.kind).toBe('rows');
        expect(s.extension).toBe(true);
        if (s.kind !== 'rows') return;
        expect(s.rows).toHaveLength(8);
        expect(s.sources).toMatch(/2026/);
        // Money (what goes out) and Income (what never comes in) are different words.
        const money = s.rows[4]!.label;
        const income = s.rows[5]!.label;
        expect(money).not.toBe(income);
        expect(income).not.toContain(money);
      },
    );

    it.each(byLang(ALL_DECKS))(
      '%s: slide 42 is a stats slide with 730 in its lead and a 10-item box',
      (_, deck) => {
        const s = slide(deck, 42);
        expect(s.kind).toBe('stats');
        expect(s.extension).toBe(true);
        if (s.kind !== 'stats') return;
        expect(s.lead).toContain('730');
        expect(s.box?.items).toHaveLength(10);
      },
    );

    it.each(byLang(ALL_DECKS))(
      '%s: slides 43 and 44 are the actions and ladder slides',
      (_, deck) => {
        expect(slide(deck, 43).kind).toBe('actions');
        expect(slide(deck, 44).kind).toBe('ladder');
        expect(deck.sections.at(-1)!.n).toBe(44);
      },
    );
  });
});

describe('deck content — pptx parity (EN, HI)', () => {
  it.each(DECKS)('%s: one section per slide of the source deck, in order', (_, deck, key) => {
    const slides = extracted[key];
    expect(slides, `extract.mjs found no deck at content/decks/${key}`).toBeDefined();
    const real = deck.sections.filter((s) => !s.extension);
    expect(real).toHaveLength(slides!.length);
    expect(real).toHaveLength(31);
    expect(real.map((s) => s.n)).toEqual(slides!.map((s) => s.n));
  });

  it('extract.mjs finds no deck for the web-only languages', () => {
    expect(Object.keys(extracted).sort()).toEqual(['pocket-superpower/en', 'pocket-superpower/hi']);
  });

  it.each(DECKS)('%s: each real slide title matches the deck', (_, deck, key) => {
    const slides = extracted[key]!;
    const norm = (s: string) => s.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
    for (const section of deck.sections.filter((s) => !s.extension)) {
      const deckText = slides[section.n - 1]!.text.map(norm).join(' ');
      expect(deckText, `slide ${section.n}`).toContain(norm(section.title));
    }
  });

  it.each(DECKS)('%s: sources present wherever the deck has them, verbatim', (_, deck, key) => {
    const slides = extracted[key]!;
    for (const section of deck.sections.filter((s) => !s.extension)) {
      const deckSource = slides[section.n - 1]!.text.find((t) => SOURCE_LINE.test(t));
      if (deckSource) {
        expect(section.sources, `slide ${section.n} sources`).toBeDefined();
        expect(deckSource.startsWith(section.sources!), `slide ${section.n} sources verbatim`).toBe(
          true,
        );
      } else {
        expect(
          section.sources,
          `slide ${section.n} has no source line in the deck`,
        ).toBeUndefined();
      }
    }
  });

  it.each(DECKS)('%s: no translation note on a page that has its own deck', (_, deck) => {
    expect(deck.hero.translationNote).toBeUndefined();
  });
});

describe('deck content — web-only translations (MR, GU) against English', () => {
  it.each(TRANSLATIONS)('%s: every section has the English section’s shape', (_, deck) => {
    for (const section of deck.sections) {
      expect(shape(section), `slide ${section.n}`).toEqual(shape(english(section)));
    }
  });

  it.each(TRANSLATIONS)(
    '%s: every number carried over exactly — none invented, rounded or dropped',
    (_, deck) => {
      for (const section of deck.sections) {
        expect(numbersIn(section), `slide ${section.n}`).toEqual(numbersIn(english(section)));
      }
    },
  );

  it.each(TRANSLATIONS)(
    '%s: helpline numbers, tel links and email are the English ones',
    (_, deck) => {
      const contacts = (d: DeckPage) =>
        deckSection(d, 'helplines').services.map(({ phones, email }) => ({ phones, email }));
      expect(contacts(deck)).toEqual(contacts(smartHuman));
      expect(deckSection(deck, 'helplines').verifyNote.trim()).toBeTruthy();
    },
  );

  it.each(TRANSLATIONS)('%s: references are the shared English lists', (_, deck) => {
    const refs = (d: DeckPage) =>
      d.sections.flatMap((s) => (s.kind === 'references' ? [s.items] : []));
    expect(refs(deck)).toEqual(refs(smartHuman));
  });

  it.each(TRANSLATIONS)(
    '%s: says plainly it is a translation, and reuses the English OG image',
    (_, deck) => {
      expect(deck.hero.translationNote?.trim()).toBeTruthy();
      expect(deck.ogImage).toBe(smartHuman.ogImage);
    },
  );
});

describe('public deck assets', () => {
  it.each(['en', 'hi'])('public/decks/pocket-superpower/%s holds only og.png + qr.png', (lang) => {
    expect(readdirSync(path.join(PUBLIC_DECKS, lang)).sort()).toEqual(['og.png', 'qr.png']);
  });

  it.each(['mr', 'gu'])('public/decks/pocket-superpower/%s holds only qr.png', (lang) => {
    expect(readdirSync(path.join(PUBLIC_DECKS, lang))).toEqual(['qr.png']);
  });

  it.each(byLang(ALL_DECKS))('%s: its OG image and QR exist on disk', (_, deck) => {
    expect(readdirSync(path.join(PUBLIC_ROOT, path.dirname(deck.ogImage)))).toContain(
      path.basename(deck.ogImage),
    );
    expect(readdirSync(path.join(PUBLIC_ROOT, deck.assetBase))).toContain('qr.png');
  });
});

describe('SEO + share URLs', () => {
  const pages = [
    ...ALL_DECKS.map((d) => [d.slug, deckSeo(d)] as const),
    ...[pledgePage, pratigyaPage, pratidnyaPage, pratignaPage].map(
      (p) => [p.slug, pledgeSeo(p)] as const,
    ),
  ];

  it.each(pages)(
    '%s: canonical never carries ?ref; hreflang lists all four languages',
    (_, seo) => {
      const meta = translatedPageMetadata(seo, 'en');
      const group = pageLanguageGroupFor(seo.path)!;
      expect(meta.alternates?.canonical).toBe(`${SITE_URL}${seo.path}`);
      expect(String(meta.openGraph?.url)).not.toContain('?ref');
      expect(String(meta.openGraph?.url).endsWith(seo.path)).toBe(true);
      expect(meta.alternates?.languages).toEqual({
        'en-IN': `${SITE_URL}${group.en}`,
        'hi-IN': `${SITE_URL}${group.translations.hi}`,
        'mr-IN': `${SITE_URL}${group.translations.mr}`,
        'gu-IN': `${SITE_URL}${group.translations.gu}`,
        'x-default': `${SITE_URL}${group.en}`,
      });
      const og = meta.openGraph as { locale?: string; alternateLocale?: string[] };
      expect(og.locale).toBe(PAGE_LANGUAGE_META[seo.lang].ogLocale);
      expect(og.alternateLocale).toEqual(
        groupPages(group)
          .filter((p) => p.lang !== seo.lang)
          .map((p) => PAGE_LANGUAGE_META[p.lang].ogLocale),
      );
      expect(seo.languageTag).toBe(PAGE_LANGUAGE_META[seo.lang].tag);
      expect(seo.ogImage).toMatch(/^\/decks\/pocket-superpower\/(en|hi)\/og\.png$/);
    },
  );

  it('share URLs carry ?ref', () => {
    expect(shareUrl('/smart-manav', 'whatsapp')).toBe(`${SITE_URL}/smart-manav?ref=whatsapp`);
    expect(shareUrl('/pratigna', 'copy').endsWith('/pratigna?ref=copy')).toBe(true);
  });
});

describe('pledge pages', () => {
  it.each([
    ['en', pledgePage, smartHuman],
    ['hi', pratigyaPage, smartManav],
    ['mr', pratidnyaPage, smartManoos],
    ['gu', pratignaPage, smartManas],
  ] as const)('%s: the pledge page reuses its deck’s slide-27 pledge', (_, page, deck) => {
    expect(page.pledge).toBe(deckSection(deck, 'pledge'));
    expect(page.hero.title).toBe(deckSection(deck, 'pledge').title);
    expect(page.deckPath).toBe(deck.path);
    expect(deck.pledgePath).toBe(page.path);
    expect(page.lang).toBe(deck.lang);
    expect(page.ogImage).toBe(deck.ogImage);
    // The pledge keeps its full ceremonial word in every language — never "promise".
    expect(page.pledge.pledgeLabel).toMatch(/^(The pledge|प्रतिज्ञा|પ્રતિજ્ઞા):$/);
    expect(page.pledge.ctaLabel).toMatch(/Pledge|प्रतिज्ञा|પ્રતિજ્ઞા/);
  });

  it('take-the-pledge goes to the SevaPremi WhatsApp line, prefilled in the page language', () => {
    const text = (page: typeof pledgePage | typeof pratigyaPage) =>
      decodeURIComponent(pledgeTakeHref(page).split('?text=')[1]!);

    for (const page of [pledgePage, pratigyaPage, pratidnyaPage, pratignaPage]) {
      expect(pledgeTakeHref(page).startsWith('https://wa.me/919820020753?text=')).toBe(true);
      expect(text(page)).toBe(pledgeMessage(page));
    }

    expect(text(pledgePage)).toContain('I will pick up my phone on purpose');
    expect(text(pledgePage)).toContain('Name:');
    expect(text(pledgePage)).toContain('Class / hostel / street:');

    expect(text(pratigyaPage)).toContain('मैं फ़ोन को आदत से नहीं, सोच-समझकर उठाऊँगा।');
    expect(text(pratigyaPage)).toContain('नाम:');
    expect(text(pratigyaPage)).toContain('क्लास / हॉस्टल / गली:');

    expect(text(pratidnyaPage)).toContain('मी फोन सवयीने नाही, विचारपूर्वक उचलेन.');
    expect(text(pratidnyaPage)).toContain('नाव:');
    expect(text(pratidnyaPage)).toContain('वर्ग / हॉस्टेल / गल्ली:');

    expect(text(pratignaPage)).toContain('હું ફોન આદતથી નહીં, સમજી-વિચારીને ઉપાડીશ.');
    expect(text(pratignaPage)).toContain('નામ:');
    expect(text(pratignaPage)).toContain('ક્લાસ / હૉસ્ટેલ / શેરી:');
  });

  it('invite-your-nine shares the pledge page itself with ?ref=pledge_invite', () => {
    for (const page of [pledgePage, pratigyaPage, pratidnyaPage, pratignaPage]) {
      const href = pledgeInviteHref(page);
      expect(href.startsWith('https://wa.me/?text=')).toBe(true);
      expect(decodeURIComponent(href)).toContain(`${page.path}?ref=pledge_invite`);
    }
  });
});
