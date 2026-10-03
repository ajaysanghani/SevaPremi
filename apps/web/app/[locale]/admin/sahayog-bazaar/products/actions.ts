'use server';

import { productModerateSchema, productSetBadgeSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export type AdminActionResult = { ok: true } | { ok: false; error: string };

export async function moderateProduct(input: unknown): Promise<AdminActionResult> {
  const parsed = productModerateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase.rpc('sevashop_product_moderate', {
    p_product_id: parsed.data.productId,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason || null,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('not a Sahayog Bazaar admin')
        ? 'You do not have permission to moderate products.'
        : 'Could not update the product. Please try again.',
    };
  }
  revalidatePath('/[locale]/admin/sahayog-bazaar/products', 'page');
  return { ok: true };
}

export async function setProductBadge(input: unknown): Promise<AdminActionResult> {
  const parsed = productSetBadgeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not signed in.' };

  const { error } = await supabase.rpc('sevashop_product_set_badge', {
    p_product_id: parsed.data.productId,
    p_granted: parsed.data.granted,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes('not a Sahayog Bazaar admin')
        ? 'You do not have permission.'
        : 'Could not update the badge. Please try again.',
    };
  }
  revalidatePath('/[locale]/admin/sahayog-bazaar/products', 'page');
  return { ok: true };
}
