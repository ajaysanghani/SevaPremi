'use server';

import { merchantReviewSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export type AdminActionResult = { ok: true } | { ok: false; error: string };

export async function reviewMerchant(input: unknown): Promise<AdminActionResult> {
  const parsed = merchantReviewSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase.rpc('sevashop_merchant_review', {
    p_merchant_id: parsed.data.merchantId,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason || null,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('not a Sahayog Bazaar admin')
        ? 'You do not have permission to review merchants.'
        : 'Could not update the merchant. Please try again.',
    };
  }

  revalidatePath('/[locale]/admin/sahayog-bazaar', 'page');
  return { ok: true };
}
