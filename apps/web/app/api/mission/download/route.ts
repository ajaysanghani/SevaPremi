import { CONTACT_EMAIL } from '@/lib/constants';
import { isFormOpen } from '@/lib/mission/config';
import { KIT_FILENAME } from '@/lib/mission/kit';
import { getKitFileUrl, getMission } from '@/lib/mission/notion';
import { readToken } from '@/lib/mission/token';

const message = (text: string, status: number) =>
  new Response(`${text} Write to ${CONTACT_EMAIL} if you need help.`, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });

/** Streams the PDF to a paid buyer. The stored file's own address is never revealed. */
export async function GET(request: Request) {
  if (!isFormOpen()) return message('Downloads are not open yet.', 503);
  const missionId = readToken(new URL(request.url).searchParams.get('token'), 'download');
  if (!missionId) return message('This download link is not valid or has expired.', 403);

  try {
    // Checked on every download, so a refund closes the link.
    const mission = await getMission(missionId);
    if (mission.paymentStatus !== 'Paid')
      return message('We could not find a completed payment for this link.', 403);

    const file = await fetch(await getKitFileUrl(), { cache: 'no-store' });
    if (!file.ok || !file.body) throw new Error(`kit file answered ${file.status}`);
    return new Response(file.body, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${KIT_FILENAME}"`,
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex',
      },
    });
  } catch (error) {
    console.error('[mission] download', error instanceof Error ? error.message : '');
    return message('The file could not be fetched just now. Please try again in a minute.', 502);
  }
}
