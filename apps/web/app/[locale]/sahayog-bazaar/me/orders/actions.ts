'use server';

import { revalidatePath } from 'next/cache';
import { orderTransitionSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';

export type OrderActionResult = { ok: true } | { ok: false; error: string };

// Buyer cancels an order that has not yet been paid/confirmed.
export async function cancelOrder(orderId: string): Promise<OrderActionResult> {
  const parsed = orderTransitionSchema.safeParse({ orderId, status: 'cancelled' });
  if (!parsed.success) return { ok: false, error: 'Invalid request.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in.' };

  const { error } = await supabase.rpc('sevashop_order_transition', {
    p_order_id: parsed.data.orderId,
    p_status: 'cancelled',
    p_reason: 'buyer_cancelled',
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('cannot cancel')
        ? 'This order can no longer be cancelled.'
        : 'Could not cancel the order. Please try again.',
    };
  }

  revalidatePath('/[locale]/sahayog-bazaar/me/orders', 'page');
  return { ok: true };
}
