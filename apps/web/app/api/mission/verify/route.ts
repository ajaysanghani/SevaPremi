import { z } from 'zod';
import { isCheckoutOpen } from '@/lib/mission/config';
import { PaymentRejected, confirmPayment } from '@/lib/mission/flow';
import { fail, json, readRequest, upstreamFailure } from '@/lib/mission/http';
import { readToken } from '@/lib/mission/token';

const bodySchema = z.object({
  orderId: z.string().regex(/^order_\w{1,40}$/),
  paymentId: z.string().regex(/^pay_\w{1,40}$/),
  signature: z.string().max(200),
});

/** Checks a payment the browser reports before releasing the download. */
export async function POST(request: Request) {
  if (!isCheckoutOpen()) return fail('not_configured', 503);
  const read = await readRequest(request, 'verify', 30);
  if ('rejected' in read) return read.rejected;

  const missionId = readToken(read.body.token, 'checkout');
  if (!missionId) return fail('expired', 401);
  const parsed = bodySchema.safeParse(read.body);
  if (!parsed.success) return fail('invalid', 400);
  try {
    return json(await confirmPayment({ missionId, ...parsed.data }));
  } catch (error) {
    if (error instanceof PaymentRejected) return fail('not_verified', 400);
    return upstreamFailure('verify', error);
  }
}
