import { deckSection, type PledgePage } from '@/lib/decks/schema';
import { smartManas } from '../smart-manas/content';
import { pledgePage } from '../pledge/content';

/**
 * Typed, editable content for /pratigna — the Gujarati દસ લોકોની પ્રતિજ્ઞા page.
 * A web-only translation of ../pledge/content.ts (there is no Gujarati deck).
 *
 * The pledge wording, steps, unit note and source line are the Gujarati page's
 * slide-27 section — edit smart-manas/content.ts, not here.
 *
 * TODO(ADR): same as /pledge — no database in v1.
 * TODO(P4.19): cross-link /digital-balance once it ships.
 */
export const pratignaPage = {
  slug: 'pratigna',
  path: '/pratigna',
  lang: 'gu',
  languageTag: 'gu-IN',
  personas: pledgePage.personas,
  deckPath: '/smart-manas',
  ogImage: smartManas.ogImage,

  seo: {
    title: 'દસ લોકોની પ્રતિજ્ઞા — પૉકેટ સુપરપાવર',
    description:
      'ફોન આદતથી નહીં, સમજી-વિચારીને ઉપાડો — તમારા ક્લાસ, હૉસ્ટેલ, શેરી કે ટીમના દસ લોકો સાથે. દસ જણ સહી કરે ત્યારે જ પ્રતિજ્ઞા ચાલુ થાય છે.',
    keywords: [
      'દસ લોકોની પ્રતિજ્ઞા',
      'ફોન પ્રતિજ્ઞા',
      'સ્ક્રીન ટાઇમ',
      'પૉકેટ સુપરપાવર',
      'સેવાપ્રેમી',
    ],
  },

  languageSwitch: smartManas.languageSwitch,

  hero: {
    eyebrow: 'પૉકેટ સુપરપાવર · દસ લોકોની પ્રતિજ્ઞા',
    title: deckSection(smartManas, 'pledge').title,
    lead: deckSection(smartManas, 'pledge').lead ?? '',
  },

  pledge: deckSection(smartManas, 'pledge'),

  take: {
    title: 'પ્રતિજ્ઞા લો',
    lead: 'WhatsApp ખૂલશે, પ્રતિજ્ઞા પહેલેથી લખેલી હશે. તમારું નામ અને તમારો ક્લાસ, હૉસ્ટેલ કે શેરી ઉમેરો, પછી મોકલી દો.',
    label: 'WhatsApp પર પ્રતિજ્ઞા લો',
    messageIntro: 'હું દસ લોકોની પ્રતિજ્ઞા લઉં છું:',
    nameField: 'નામ:',
    unitField: 'ક્લાસ / હૉસ્ટેલ / શેરી:',
    notice:
      'તમારો મેસેજ WhatsApp પર સેવાપ્રેમી ટીમ પાસે જાય છે, જે પ્રતિજ્ઞાઓ હાથથી ગણે છે. પહેલું નામ અને તમારો ક્લાસ કે ટીમ પૂરતાં છે. 18 થી ઓછી ઉંમર છે? મોકલતાં પહેલાં મમ્મી-પપ્પાને કહી દો.',
  },

  invite: {
    title: 'તમારા નવ લોકોને બોલાવો',
    lead: 'એકલા આ પ્રતિજ્ઞા કંઈ નથી કરતી. એ જ ક્લાસ, હૉસ્ટેલના માળ, શેરી કે ટીમના નવ લોકોને મોકલો.',
    label: 'WhatsApp પર નવ લોકોને બોલાવો',
    whatsappText:
      'મેં દસ લોકોની પ્રતિજ્ઞા લીધી છે — અમે દસ જણ સહી કરીએ ત્યારે જ એ ચાલુ થાય છે. મારી સાથે જોડા:',
    copyLabel: 'લિંક કૉપી કરો',
    copiedLabel: 'લિંક કૉપી થઈ ગઈ',
  },

  deckLink: {
    lead: 'આ પ્રતિજ્ઞા કેમ? આખી ટૉક, 10 મિનિટમાં વાંચો.',
    label: 'પૉકેટ સુપરપાવર વાંચો',
  },
} satisfies PledgePage;
