import { deckSection, type PledgePage } from '@/lib/decks/schema';
import { smartManoos } from '../smart-manoos/content';
import { pledgePage } from '../pledge/content';

/**
 * Typed, editable content for /pratidnya — the Marathi दहा जणांची प्रतिज्ञा page.
 * A web-only translation of ../pledge/content.ts (there is no Marathi deck).
 *
 * The pledge wording, steps, unit note and source line are the Marathi page's
 * slide-27 section — edit smart-manoos/content.ts, not here.
 *
 * TODO(ADR): same as /pledge — no database in v1.
 * TODO(P4.19): cross-link /digital-balance once it ships.
 */
export const pratidnyaPage = {
  slug: 'pratidnya',
  path: '/pratidnya',
  lang: 'mr',
  languageTag: 'mr-IN',
  personas: pledgePage.personas,
  deckPath: '/smart-manoos',
  ogImage: smartManoos.ogImage,

  seo: {
    title: 'दहा जणांची प्रतिज्ञा — पॉकेट सुपरपॉवर',
    description:
      'फोन सवयीने नाही, विचारपूर्वक उचला — तुमच्या वर्गातल्या, हॉस्टेलमधल्या, गल्लीतल्या किंवा टीममधल्या दहा जणांसोबत. दहा जणांनी सही केली तरच प्रतिज्ञा सुरू होते.',
    keywords: [
      'दहा जणांची प्रतिज्ञा',
      'फोन प्रतिज्ञा',
      'स्क्रीन टाइम',
      'पॉकेट सुपरपॉवर',
      'सेवाप्रेमी',
    ],
  },

  languageSwitch: smartManoos.languageSwitch,

  hero: {
    eyebrow: 'पॉकेट सुपरपॉवर · दहा जणांची प्रतिज्ञा',
    title: deckSection(smartManoos, 'pledge').title,
    lead: deckSection(smartManoos, 'pledge').lead ?? '',
  },

  pledge: deckSection(smartManoos, 'pledge'),

  take: {
    title: 'प्रतिज्ञा घ्या',
    lead: 'WhatsApp उघडेल, प्रतिज्ञा आधीच लिहिलेली असेल. तुमचं नाव आणि तुमचा वर्ग, हॉस्टेल किंवा गल्ली लिहा, मग पाठवा.',
    label: 'WhatsApp वर प्रतिज्ञा घ्या',
    messageIntro: 'मी दहा जणांची प्रतिज्ञा घेत आहे:',
    nameField: 'नाव:',
    unitField: 'वर्ग / हॉस्टेल / गल्ली:',
    notice:
      'तुमचा मेसेज WhatsApp वर सेवाप्रेमी टीमकडे जातो, जी प्रतिज्ञा हाताने मोजते. पहिलं नाव आणि तुमचा वर्ग किंवा टीम एवढं पुरे. 18 पेक्षा कमी वय आहे? पाठवण्याआधी आई-बाबांना सांगा.',
  },

  invite: {
    title: 'तुमच्या नऊ जणांना बोलवा',
    lead: 'एकट्याने ही प्रतिज्ञा काहीच करत नाही. त्याच वर्गातल्या, हॉस्टेलच्या मजल्यावरच्या, गल्लीतल्या किंवा टीममधल्या नऊ जणांना पाठवा.',
    label: 'WhatsApp वर नऊ जणांना बोलवा',
    whatsappText:
      'मी दहा जणांची प्रतिज्ञा घेतली आहे — आम्ही दहा जणांनी सही केली तरच ती सुरू होते. माझ्यासोबत ये:',
    copyLabel: 'लिंक कॉपी करा',
    copiedLabel: 'लिंक कॉपी झाली',
  },

  deckLink: {
    lead: 'ही प्रतिज्ञा का? पूर्ण टॉक, 10 मिनिटांत वाचा.',
    label: 'पॉकेट सुपरपॉवर वाचा',
  },
} satisfies PledgePage;
