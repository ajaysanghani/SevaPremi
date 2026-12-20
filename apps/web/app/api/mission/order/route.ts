import { isCheckoutOpen } from '@/lib/mission/config';
import { startCheckout } from '@/lib/mission/flow';
import { fail, json, readRequest, upstreamFailure } from '@/lib/mission/http';
import { readToken } from '@/lib/mission/token';

/** Opens (or reopens) checkout for a saved mission. */
export async function POST(request: Request) {
  if (!isCheckoutOpen()) return fail('not_configured', 503);
  const read = await readRequest(request, 'order', 30);
  if ('rejected' in read) return read.rejected;

  const missionId = readToken(read.body.token, 'checkout');
  if (!missionId) return fail('expired', 401);
  try {
    return json(await startCheckout(missionId));
  } catch (error) {
    return upstreamFailure('order', error);
  }
}
