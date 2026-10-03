'use server';

import { headers } from 'next/headers';
import { saathiInterestSignalSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';

export type SubmitInterestResult = { ok: true } | { ok: false; error: string; field?: string };

export async function submitSaathiInterest(input: unknown): Promise<SubmitInterestResult> {
  const parsed = saathiInterestSignalSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const headerStore = await headers();
  const referrerUrl = data.referrerUrl || headerStore.get('referer') || null;

  const { error } = await supabase.from('saathi_interest_signals').insert({
    name: data.name,
    phone: data.phone,
    email: data.email && data.email !== '' ? data.email : null,
    locality_text: data.localityText,
    age: data.age ?? null,
    languages: data.languages,
    why_text: data.whyText ?? null,
    past_community_work_text: data.pastCommunityWorkText ?? null,
    time_3_to_6_months_confirmed: data.time3To6MonthsConfirmed,
    no_political_role_confirmed: data.noPoliticalRoleConfirmed,
    charter_read_confirmed: data.charterReadConfirmed,
    source: data.source,
    referrer_url: referrerUrl,
    utm_source: data.utmSource && data.utmSource !== '' ? data.utmSource : null,
    utm_campaign: data.utmCampaign && data.utmCampaign !== '' ? data.utmCampaign : null,
    user_id: user?.id ?? null,
  });

  if (error) {
    return {
      ok: false,
      error: 'We could not record your interest. Please try again, or email us directly.',
    };
  }

  return { ok: true };
}
