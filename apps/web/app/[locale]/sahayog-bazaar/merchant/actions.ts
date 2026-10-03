'use server';

import { productCreateSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export type ProductActionResult =
  | { ok: true; productId?: string }
  | { ok: false; error: string; field?: string };

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function toPaise(rupees: string): number {
  const n = parseFloat(rupees);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

export async function createProduct(formData: FormData): Promise<ProductActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in.' };

  const { data: merchantRows } = await supabase
    .from('merchants')
    .select('id, status')
    .eq('owner_profile_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1);
  const merchant = (merchantRows ?? [])[0] as { id: string; status: string } | undefined;
  if (!merchant || merchant.status !== 'approved') {
    return {
      ok: false,
      error: 'Your merchant account must be approved before you can list products.',
    };
  }

  const mrpRaw = (formData.get('mrp') ?? '').toString().trim();
  const candidate = {
    title: (formData.get('title') ?? '').toString().trim(),
    descriptionMd: (formData.get('descriptionMd') ?? '').toString().trim(),
    productKindSlug: (formData.get('productKindSlug') ?? '').toString().trim(),
    pricePaise: toPaise((formData.get('price') ?? '').toString()),
    mrpPaise: mrpRaw ? toPaise(mrpRaw) : undefined,
    unit: (formData.get('unit') ?? 'each').toString().trim() || 'each',
    hsnCode: (formData.get('hsnCode') ?? '').toString().trim(),
    taxRateBps: 0,
  };

  const parsed = productCreateSchema.safeParse(candidate);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }
  const d = parsed.data;

  const slug = `${slugify(d.title) || 'product'}-${crypto.randomUUID().slice(0, 8)}`;
  const { data: inserted, error } = await supabase
    .from('sevashop_products')
    .insert({
      slug,
      merchant_id: merchant.id,
      title: d.title,
      description_md: d.descriptionMd || null,
      product_kind_slug: d.productKindSlug,
      price_paise: d.pricePaise,
      mrp_paise: d.mrpPaise ?? null,
      unit: d.unit,
      hsn_code: d.hsnCode || null,
      tax_rate_bps: d.taxRateBps,
      status: 'draft',
      created_by: user.id,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    if (error?.code === '23505') {
      return {
        ok: false,
        error: 'A product with a similar name already exists — tweak the title.',
      };
    }
    return { ok: false, error: 'Could not create the product. Please try again.' };
  }

  revalidatePath('/[locale]/sahayog-bazaar/merchant', 'page');
  return { ok: true, productId: inserted.id };
}

// Owner transitions allowed by the guard trigger: draft→pending_review (submit) and active→draft (unpublish).
export async function setProductStatus(
  productId: string,
  next: 'pending_review' | 'draft',
): Promise<ProductActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in.' };

  const { error } = await supabase
    .from('sevashop_products')
    .update({ status: next })
    .eq('id', productId);
  if (error) return { ok: false, error: 'Could not update the product. Please try again.' };

  revalidatePath('/[locale]/sahayog-bazaar/merchant', 'page');
  return { ok: true };
}
