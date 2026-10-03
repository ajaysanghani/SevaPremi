'use server';

import { revalidatePath } from 'next/cache';
import { orderTransitionSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';

export type PackResult = { ok: true } | { ok: false; error: string };

// Kendra operator marks a confirmed order packed (reserve → sale).
export async function packOrder(orderId: string): Promise<PackResult> {
  const parsed = orderTransitionSchema.safeParse({ orderId, status: 'packed' });
  if (!parsed.success) return { ok: false, error: 'Invalid request.' };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in.' };

  const { error } = await supabase.rpc('sevashop_order_transition', {
    p_order_id: parsed.data.orderId,
    p_status: 'packed',
    p_reason: null,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('operator')
        ? 'You do not operate this Kendra.'
        : error.message.includes('confirmed')
          ? 'Only confirmed (paid) orders can be packed.'
          : 'Could not pack the order. Please try again.',
    };
  }

  revalidatePath('/[locale]/sahayog-bazaar/kendra/orders', 'page');
  return { ok: true };
}
