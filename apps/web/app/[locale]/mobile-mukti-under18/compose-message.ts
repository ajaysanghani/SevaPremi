import type { SmartHumanComposeInput, SmartHumanIntent } from '@sevapremi/validators';
import { ROLE_COPY, MOBILE_MUKTI_PATH, mobileMuktiUnder18 } from './content';
import { SITE_URL, canonicalUrl } from '@/lib/seo/canonical';

/**
 * Builds the WhatsApp / email message the compose block sends.
 *
 * Pure and deterministic — no clock, no randomness — so the same form always
 * produces the same text, and the same body can be handed to `waContactUrl()`
 * or a `mailto:` without drifting between the two.
 *
 * Nothing here is persisted: WhatsApp carries the sender's number, so the form
 * never asks for one and the page stores nothing.
 */

export const roleLabel = (key: SmartHumanComposeInput['role']): string =>
  ROLE_COPY.find((r) => r.key === key)?.messageRole ?? ROLE_COPY[0]!.messageRole;

/** The canonical page URL, written into every message so replies have context. */
export const PAGE_URL = `${SITE_URL}${MOBILE_MUKTI_PATH}`;

export function composeMessage(
  values: SmartHumanComposeInput,
  intent: SmartHumanIntent = 'workshop',
): string {
  const block = mobileMuktiUnder18.compose[intent];
  const note = values.message.trim();

  const lines = [
    block.messageHeading,
    '',
    `Name: ${values.name.trim()}`,
    `I am a: ${roleLabel(values.role)}`,
    `Village / City: ${values.place.trim()}`,
    `Interested in piloting: ${values.pilot === 'yes' ? 'Yes' : 'Not yet'}`,
  ];

  if (note) lines.push('', `${block.noteLabel}: ${note}`);
  lines.push('', `Sent from ${PAGE_URL}`);

  return lines.join('\n');
}

/** The link a visitor shares with one parent — copy plus a tagged page URL. */
export function shareText(ref: 'whatsapp' | 'copy' | 'qr'): string {
  return `${mobileMuktiUnder18.share.message}\n\n${shareLink(ref)}`;
}

export function shareLink(ref: 'whatsapp' | 'copy' | 'qr'): string {
  return `${canonicalUrl('en', MOBILE_MUKTI_PATH)}?ref=${ref}`;
}
