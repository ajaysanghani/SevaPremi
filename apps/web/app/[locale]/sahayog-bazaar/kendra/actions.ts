'use server';

import { goodsReceiptSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export type ReceiptResult = { ok: true } | { ok: false; error: string };

export async function receiveGoods(input: unknown): Promise<ReceiptResult> {
  const parsed = goodsReceiptSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in.' };

  const { error } = await supabase.rpc('kendra_goods_receipt', {
    p_consignment_id: parsed.data.consignmentId,
    p_lines: parsed.data.lines.map((l) => ({ line_id: l.lineId, qty_received: l.qtyReceived })),
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('not the Kendra operator')
        ? 'You do not operate this Kendra.'
        : error.message.includes('already processed')
          ? 'This deposit has already been received. Refresh to see the latest.'
          : 'Could not record the receipt. Please try again.',
    };
  }

  revalidatePath('/[locale]/sahayog-bazaar/kendra', 'page');
  return { ok: true };
}
