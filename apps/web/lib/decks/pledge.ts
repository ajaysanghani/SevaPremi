import { waContactUrl } from '@/lib/constants';
import { shareUrl } from './meta';
import type { PledgePage } from './schema';

/** The prefilled "take the pledge" message, in the page's language. */
export function pledgeMessage(page: PledgePage): string {
  return [
    page.take.messageIntro,
    `“${page.pledge.pledgeText}”`,
    '',
    `${page.take.nameField} `,
    `${page.take.unitField} `,
  ].join('\n');
}

/** "Take the pledge" — to SevaPremi's WhatsApp line. v1 has no database. */
export function pledgeTakeHref(page: PledgePage): string {
  return waContactUrl(pledgeMessage(page));
}

/** "Invite your nine" — WhatsApp share-to-anyone of this page, `?ref=pledge_invite`. */
export function pledgeInviteHref(page: PledgePage): string {
  return `https://wa.me/?text=${encodeURIComponent(
    `${page.invite.whatsappText} ${shareUrl(page.path, 'pledge_invite')}`,
  )}`;
}
