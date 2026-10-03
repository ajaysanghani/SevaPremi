import { deckSection, type PledgePage } from '@/lib/decks/schema';
import { smartManav } from '../smart-manav/content';
import { pledgePage } from '../pledge/content';

/**
 * Typed, editable content for /pratigya — the Hindi दस लोगों की प्रतिज्ञा page.
 * The English twin is ../pledge/content.ts (the URL printed on the decks).
 *
 * The pledge wording, steps, unit note and source line are the Hindi deck's
 * slide-27 section — edit smart-manav/content.ts, not here.
 *
 * TODO(ADR): same as /pledge — no database in v1; a signup + activation counter
 * needs an ADR, RLS and the PII rules (CLAUDE.md hard rules 1, 7, 10),
 * including parental consent for minors (DPDP Act 2023 §9).
 * TODO(P4.19): cross-link /digital-balance once it ships.
 */
export const pratigyaPage = {
  slug: 'pratigya',
  path: '/pratigya',
  lang: 'hi',
  languageTag: 'hi-IN',
  personas: pledgePage.personas,
  deckPath: '/smart-manav',
  ogImage: '/decks/pocket-superpower/hi/og.png',

  seo: {
    title: 'दस लोगों की प्रतिज्ञा — पॉकेट सुपरपावर',
    description:
      'फ़ोन को आदत से नहीं, इरादे से उठाओ — अपनी क्लास, हॉस्टल, गली या टीम के दस लोगों के साथ। प्रतिज्ञा तभी चालू होती है जब दस लोग साइन करें।',
    keywords: [
      'दस लोगों की प्रतिज्ञा',
      'फ़ोन प्रतिज्ञा',
      'स्क्रीन टाइम',
      'पॉकेट सुपरपावर',
      'सेवाप्रेमी',
    ],
  },

  languageSwitch: { label: 'भाषा चुनें' },

  hero: {
    eyebrow: 'पॉकेट सुपरपावर · दस लोगों की प्रतिज्ञा',
    title: deckSection(smartManav, 'pledge').title,
    lead: deckSection(smartManav, 'pledge').lead ?? '',
  },

  pledge: deckSection(smartManav, 'pledge'),

  take: {
    title: 'प्रतिज्ञा लो',
    lead: 'WhatsApp खुलेगा, प्रतिज्ञा पहले से लिखी होगी। अपना नाम और अपनी क्लास, हॉस्टल या गली जोड़ो, फिर भेज दो।',
    label: 'WhatsApp पर प्रतिज्ञा लो',
    messageIntro: 'मैं दस लोगों की प्रतिज्ञा ले रहा/रही हूँ:',
    nameField: 'नाम:',
    unitField: 'क्लास / हॉस्टल / गली:',
    notice:
      'तुम्हारा मैसेज WhatsApp पर सेवाप्रेमी टीम के पास जाता है, जो प्रतिज्ञाएँ हाथ से गिनती है। पहला नाम और अपनी क्लास या टीम काफ़ी है। 18 से कम हो? भेजने से पहले मम्मी-पापा को बता दो।',
  },

  invite: {
    title: 'अपने नौ लोगों को बुलाओ',
    lead: 'अकेले यह प्रतिज्ञा कुछ नहीं करती। उसी क्लास, हॉस्टल फ़्लोर, गली या टीम के नौ लोगों को भेजो।',
    label: 'WhatsApp पर नौ लोगों को बुलाओ',
    whatsappText:
      'मैंने दस लोगों की प्रतिज्ञा ली है — यह दस लोगों के साइन करने पर ही चालू होती है। मेरे साथ जुड़ो:',
    copyLabel: 'लिंक कॉपी करें',
    copiedLabel: 'लिंक कॉपी हो गया',
  },

  deckLink: {
    lead: 'यह प्रतिज्ञा क्यों? पूरी प्रस्तुति, 10 मिनट में पढ़ें।',
    label: 'पॉकेट सुपरपावर पढ़ें',
  },
} satisfies PledgePage;
