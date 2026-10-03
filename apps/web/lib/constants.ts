/** Public invite link for the SevaPremi community WhatsApp group. */
export const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/JufgEWkjkdU3wIO1zEt9Gp';

/** Contact address for collaborators, partners, NGOs, officials and press. */
export const CONTACT_EMAIL = 'team@sevapremi.com';

/** Direct WhatsApp line — display strings + wa.me deep link. */
export const WHATSAPP_CONTACT_LOCAL_DISPLAY = '98200 20753';
export const WHATSAPP_CONTACT_DISPLAY = `+91 ${WHATSAPP_CONTACT_LOCAL_DISPLAY}`;
export const WHATSAPP_CONTACT_URL = 'https://wa.me/919820020753';

/**
 * wa.me deep link to the SevaPremi line with a pre-filled message. Used by the
 * stakeholder one-pagers (/stakeholders/<slug>) so each "Message us" button opens WhatsApp
 * with copy tailored to that stakeholder.
 */
export const waContactUrl = (message: string): string =>
  `${WHATSAPP_CONTACT_URL}?text=${encodeURIComponent(message)}`;
