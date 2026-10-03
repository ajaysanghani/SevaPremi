import { deckSection, type PledgePage } from '@/lib/decks/schema';
import { smartHuman } from '../smart-human/content';

/**
 * Typed, editable content for /pledge — the English 10-Person Pledge page.
 * Slide 27 of both printed decks sends people to "sevapremi.com/pledge", so
 * this page opens with the language switcher (Hindi, Marathi, Gujarati twins).
 *
 * The pledge wording, steps, unit note and source line are the deck's own
 * slide-27 section — edit smart-human/content.ts, not here.
 *
 * TODO(ADR): v1 has no database — "Take the pledge" opens WhatsApp and a human
 * counts. A DB-backed signup + ten-person activation counter needs an ADR first
 * (DB v2 schema freeze), with RLS + negative tests and the PII column rules for
 * name / class-hostel-street (CLAUDE.md hard rules 1, 7, 10). The audience
 * includes minors — the ADR must cover parental consent under DPDP Act 2023 §9.
 * TODO(P4.19): cross-link /digital-balance once it ships — P4.19 §5.4 defines its
 * own pledge; decide then whether the two pledges merge or point at each other.
 */
export const pledgePage = {
  slug: 'pledge',
  path: '/pledge',
  lang: 'en',
  languageTag: 'en-IN',
  personas: ['sevapremi', 'leader', 'connector', 'influencer'],
  deckPath: '/smart-human',
  ogImage: '/decks/pocket-superpower/en/og.png',

  seo: {
    title: 'The 10-Person Pledge — Pocket Superpower',
    description:
      'Pick up your phone on purpose, not on reflex — with ten people from your class, hostel, street or team. The pledge only activates when ten sign.',
    keywords: ['10-Person Pledge', 'phone pledge', 'screen time', 'Pocket Superpower', 'SevaPremi'],
  },

  languageSwitch: { label: 'Choose a language' },

  hero: {
    eyebrow: 'Pocket Superpower · The 10-Person Pledge',
    title: deckSection(smartHuman, 'pledge').title,
    lead: deckSection(smartHuman, 'pledge').lead ?? '',
  },

  pledge: deckSection(smartHuman, 'pledge'),

  take: {
    title: 'Take the pledge',
    lead: 'Opens WhatsApp with the pledge filled in. Add your name and your class, hostel or street, then send.',
    label: 'Take the pledge on WhatsApp',
    messageIntro: "I'm taking the 10-Person Pledge:",
    nameField: 'Name:',
    unitField: 'Class / hostel / street:',
    notice:
      'Your message goes to the SevaPremi team on WhatsApp, who count pledges by hand. A first name and your class or team are enough. Under 18? Tell a parent before you send.',
  },

  invite: {
    title: 'Invite your nine',
    lead: 'The pledge does nothing alone. Send it to nine people from the same class, hostel floor, street or team.',
    label: 'Invite your nine on WhatsApp',
    whatsappText:
      "I've taken the 10-Person Pledge — it only activates when ten of us sign. Join me:",
    copyLabel: 'Copy link',
    copiedLabel: 'Link copied',
  },

  deckLink: {
    lead: 'Why this pledge? The full talk, readable in 10 minutes.',
    label: 'Read Pocket Superpower',
  },
} satisfies PledgePage;
