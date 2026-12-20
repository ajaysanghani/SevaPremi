import { isCheckoutOpen } from '@/lib/mission/config';
import { applyWebhook, type WebhookEvent } from '@/lib/mission/flow';
import { fail, json, upstreamFailure } from '@/lib/mission/http';
import { isWebhookSignatureValid } from '@/lib/mission/razorpay';

/** Razorpay calls this even when the buyer's browser has closed. */
export async function POST(request: Request) {
  if (!isCheckoutOpen()) return fail('not_configured', 503);
  // The signature covers the exact bytes, so it is checked before parsing.
  const raw = await request.text();
  if (!isWebhookSignatureValid(raw, request.headers.get('x-razorpay-signature') ?? ''))
    return fail('signature', 401);
  try {
    await applyWebhook(JSON.parse(raw) as WebhookEvent);
    return json({ ok: true });
  } catch (error) {
    // A non-2xx answer makes Razorpay deliver the event again.
    return upstreamFailure('webhook', error);
  }
}
