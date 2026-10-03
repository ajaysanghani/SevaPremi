'use server';

import { merchantApplySchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';

export type SubmitMerchantResult =
  | { ok: true; merchantId: string }
  | { ok: false; error: string; field?: string };

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function submitMerchantApplication(formData: FormData): Promise<SubmitMerchantResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please sign in to apply.' };

  const candidate = {
    displayName: (formData.get('displayName') ?? '').toString().trim(),
    descriptionMd: (formData.get('descriptionMd') ?? '').toString().trim(),
    ecoCredentials: (formData.get('ecoCredentials') ?? '').toString().trim(),
    gstin: (formData.get('gstin') ?? '').toString().trim(),
    localityId: (formData.get('localityId') ?? '').toString().trim(),
  };

  const parsed = merchantApplySchema.safeParse(candidate);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }
  const data = parsed.data;

  const slug = `${slugify(data.displayName) || 'merchant'}-${user.id.slice(0, 8)}`;

  const { data: inserted, error } = await supabase
    .from('merchants')
    .insert({
      slug,
      owner_profile_id: user.id,
      display_name: data.displayName,
      description_md: data.descriptionMd || null,
      eco_credentials: data.ecoCredentials || null,
      gstin: data.gstin || null,
      locality_id: data.localityId || null,
      status: 'submitted',
      created_by: user.id,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    if (error?.code === '23505') {
      return { ok: false, error: 'You already have a Sahayog Bazaar merchant application.' };
    }
    return { ok: false, error: 'Could not submit your application. Please try again.' };
  }

  return { ok: true, merchantId: inserted.id };
}
