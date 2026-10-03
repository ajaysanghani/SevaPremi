'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  blueprintListingUpsert,
  PLATFORM_PCT_DEFAULT,
  computeDesignerPct,
  type BlueprintListingUpsert,
} from '@sevapremi/validators';

export type UpsertListingResult = { ok: true } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// upsertListing — blueprint author publishes or updates their pricing listing.
//
// platform_pct is ALWAYS set to PLATFORM_PCT_DEFAULT server-side; the client
// cannot override it. designer_pct is derived (100 - ngo_pct - platform_pct).
// RLS INSERT/UPDATE policy on blueprint_listings enforces author_id = auth.uid().
// ---------------------------------------------------------------------------
export async function upsertListing(
  blueprintContentId: string,
  blueprintSlug: string,
  locale: string,
  rawInput: unknown,
): Promise<UpsertListingResult> {
  const parsed = blueprintListingUpsert.safeParse(rawInput);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: first?.message ?? 'Invalid listing input.' };
  }
  const data: BlueprintListingUpsert = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'You must be signed in to manage a listing.' };
  }

  // Derive designer_pct; platform_pct is a server constant (not trusted from client)
  const platformPct = PLATFORM_PCT_DEFAULT;
  const designerPct = computeDesignerPct(data.ngo_pct, platformPct);

  const { error: upsertErr } = await supabase.from('blueprint_listings').upsert(
    {
      blueprint_content_id: blueprintContentId,
      pricing_mode: data.pricing_mode,
      price_paise: data.pricing_mode === 'fixed' ? (data.price_paise ?? null) : null,
      min_pwyw_paise: data.pricing_mode === 'pwyw' ? (data.min_pwyw_paise ?? null) : null,
      ngo_pct: data.ngo_pct,
      platform_pct: platformPct,
      designer_pct: designerPct,
      promo_opt_in: data.promo_opt_in,
      status: data.status,
    },
    { onConflict: 'blueprint_content_id' },
  );

  if (upsertErr) {
    return { ok: false, error: upsertErr.message };
  }

  revalidatePath(`/${locale}/solution-blueprints/${blueprintSlug}`, 'page');
  return { ok: true };
}
