import { describe, it, expect } from 'vitest';
import { ROLE_COPY, mobileMuktiUnder18 as c } from './content';

/**
 * The campaign's tone is a product decision, not a style preference — so it is
 * pinned here. Everything a visitor reads on /mobile-mukti-under18 lives in
 * content.ts, which makes these checks exhaustive by construction.
 */

/** Vocabulary this campaign never uses: shaming, alarm, or clinical language. */
const BANNED = [
  'addict',
  'addiction',
  'addicted',
  'disorder',
  'damage',
  'brain',
  'dopamine',
  'toxic',
  'epidemic',
  'crisis',
  'detox',
  'rehab',
  'ban',
];

/** Lines the founder wrote; the page must carry them word for word. */
const VERBATIM = [
  'What if your child didn’t need a smartphone?',
  'Your child does not need a smartphone to have a rich life.',
  'Less scrolling. More living.',
  'Don’t just tell children to put the phone down. Help build a life they want to look up for.',
  'It takes a village to raise a child. Not a phone pretending to be one.',
  'Children don’t need more rules. They need a richer life.',
  'Remove the distraction. Replace it with possibility.',
  'Don’t just take the phone away.',
  'Help build something better to put in its place.',
];

type Entry = { path: string; value: string };

function collectStrings(node: unknown, path = '', acc: Entry[] = []): Entry[] {
  if (typeof node === 'string') {
    acc.push({ path, value: node });
  } else if (Array.isArray(node)) {
    node.forEach((child, i) => collectStrings(child, `${path}[${i}]`, acc));
  } else if (node && typeof node === 'object') {
    for (const [key, child] of Object.entries(node)) {
      collectStrings(child, path ? `${path}.${key}` : key, acc);
    }
  }
  return acc;
}

const strings = collectStrings({ content: c, roles: ROLE_COPY });
const prose = strings.filter((s) => !s.path.endsWith('.href') && !s.path.includes('.href'));
const hrefs = strings.filter((s) => s.path.endsWith('href'));

describe('mobile-mukti-under18 content', () => {
  it('has no empty or whitespace-only strings', () => {
    const empty = strings.filter((s) => s.value.trim().length === 0).map((s) => s.path);
    expect(empty).toEqual([]);
  });

  it('never uses shaming, alarmist or clinical vocabulary', () => {
    const hits: string[] = [];
    for (const word of BANNED) {
      const re = new RegExp(`\\b${word}\\b`, 'i');
      for (const entry of prose) {
        if (re.test(entry.value)) hits.push(`${word} → ${entry.path}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('makes no statistical or research claims', () => {
    const claims = /\b(\d+\s?%|percent|studies show|research shows|scientists|according to)\b/i;
    expect(prose.filter((s) => claims.test(s.value)).map((s) => s.path)).toEqual([]);
  });

  it('carries the campaign lines verbatim', () => {
    const haystack = prose.map((s) => s.value).join('\n');
    for (const line of VERBATIM) {
      expect(haystack).toContain(line);
    }
  });

  it('only links to in-app paths, WhatsApp, mailto or on-page anchors', () => {
    const allowed = ['/', 'https://wa.me', 'https://chat.whatsapp.com', 'mailto:', '#'];
    const bad = hrefs
      .filter((h) => !allowed.some((prefix) => h.value.startsWith(prefix)))
      .map((h) => `${h.path} → ${h.value}`);
    expect(bad).toEqual([]);
    expect(hrefs.length).toBeGreaterThan(0);
  });

  it('answers exactly five objections', () => {
    expect(c.faq.items).toHaveLength(5);
    for (const item of c.faq.items) {
      expect(item.q.endsWith('?')).toBe(true);
      expect(item.a.length).toBeGreaterThan(40);
    }
  });

  it('makes six promises to a parent', () => {
    expect(c.promise.lines).toHaveLength(6);
  });

  it('declares the personas the route serves', () => {
    expect(c.personas.length).toBeGreaterThan(0);
  });

  it('offers five roles, each with its own labels and coaching copy', () => {
    expect(ROLE_COPY).toHaveLength(5);
    const coaches = new Set(ROLE_COPY.map((r) => r.coach));
    const ctas = new Set(ROLE_COPY.map((r) => r.primaryCta));
    expect(coaches.size).toBe(5);
    expect(ctas.size).toBe(5);
  });

  it('keeps the role → CTA label map stable', () => {
    expect(
      Object.fromEntries(
        ROLE_COPY.map((r) => [r.key, { primary: r.primaryCta, sticky: r.stickyCta }]),
      ),
    ).toMatchSnapshot();
  });

  it('lists the nine reflective questions and the nine discovery questions', () => {
    expect(c.question.items).toHaveLength(9);
    expect(c.cocreate.questions).toHaveLength(9);
  });

  it('keeps the section lists at the lengths the page is designed around', () => {
    expect(c.areas.items).toHaveLength(6);
    expect(c.takes.items).toHaveLength(7);
    expect(c.levels.items).toHaveLength(3);
    expect(c.cocreate.workshop.outcomes).toHaveLength(7);
    expect(c.getInvolved.items).toHaveLength(9);
    expect(c.villages.items).toHaveLength(9);
    expect(c.suggest.prompts).toHaveLength(5);
  });

  it('names six pulls on a child, and the page renders areas → pulls → takes → levels', () => {
    expect(c.pulls.title).toBe('What’s pulling at them');
    expect(c.pulls.items).toHaveLength(6);
    const keys = Object.keys(c);
    expect(keys.indexOf('pulls')).toBe(keys.indexOf('areas') + 1);
    expect(keys.indexOf('takes')).toBe(keys.indexOf('pulls') + 1);
    expect(keys.indexOf('levels')).toBe(keys.indexOf('takes') + 1);
  });

  it('names seven things a phone can take, each with what comes back, and no income', () => {
    expect(c.takes.title).toBe('7 things a phone can quietly take, and what children get back');
    expect(c.takes.items).toHaveLength(7);
    for (const item of c.takes.items) {
      expect(item.takes.trim().length).toBeGreaterThan(0);
      expect(item.back.trim().length).toBeGreaterThan(0);
      expect(item.icon.trim().length).toBeGreaterThan(0);
    }
    expect(c.takes.items.map((i) => i.title.toLowerCase())).not.toContain('income');
    expect(new Set(c.takes.items.map((i) => i.title)).size).toBe(7);
  });

  it('cross-links adults to the Smart Human guide in all four languages, in the FAQ and footer', () => {
    for (const guide of [c.faq.adultGuide, c.footer.adultGuide]) {
      expect(guide.lead).toContain('Over 18?');
      expect(guide.links.map((l) => [l.href, l.lang])).toEqual([
        ['/smart-human', 'en'],
        ['/smart-manav', 'hi'],
        ['/smart-manoos', 'mr'],
        ['/smart-manas', 'gu'],
      ]);
    }
  });

  it('uses the SEO title and description the plan settled on', () => {
    expect(c.seo.title).toBe(
      'Mobile Mukti Under 18 — Help Build a Phone-Free Childhood | SevaPremi',
    );
    expect(c.seo.description).toContain('Mobile Mukti Under 18 co-creation workshop');
  });
});
