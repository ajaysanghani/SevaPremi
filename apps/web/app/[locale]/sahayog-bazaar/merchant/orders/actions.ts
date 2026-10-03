'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

type Res = { ok: true } | { ok: false; error: string };

const dispatchSchema = z.object({
  orderId: z.string().uuid(),
  trackingRef: z.string().trim().max(120).optional().default(''),
});

function mapErr(msg: string): string {
  if (msg.includes('only confirmed')) return 'This order can no longer be dispatched.';
  if (msg.includes('only dispatched')) return 'This order can no longer be marked delivered.';
  if (msg.includes('merchant or ops')) return 'You are not allowed to fulfil this order.';
  return 'Could not update the order. Please try again.';
}

// Mark an order dispatched (confirmed → dispatched) with an optional courier
// tracking reference. Auth + state are enforced in sevashop_order_dispatch.
export async function dispatchOrder(orderId: string, trackingRef: string): Promise<Res> {
  const parsed = dispatchSchema.safeParse({ orderId, trackingRef });
  if (!parsed.success) return { ok: false, error: 'Invalid dispatch details.' };

  const supabase = await createClient();
  const { error } = await supabase.rpc('sevashop_order_dispatch', {
    p_order_id: parsed.data.orderId,
    p_tracking_ref: parsed.data.trackingRef || null,
  });
  if (error) return { ok: false, error: mapErr(error.message) };
  return { ok: true };
}

// Mark an order delivered (dispatched → delivered).
export async function markDelivered(orderId: string): Promise<Res> {
  if (!z.string().uuid().safeParse(orderId).success) return { ok: false, error: 'Invalid order.' };

  const supabase = await createClient();
  const { error } = await supabase.rpc('sevashop_order_deliver', { p_order_id: orderId });
  if (error) return { ok: false, error: mapErr(error.message) };
  return { ok: true };
}
