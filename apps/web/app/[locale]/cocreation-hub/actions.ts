'use server';

import { headers } from 'next/headers';
import { hubInterestSignalSchema } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';

export type SubmitHubInterestResult = { ok: true } | { ok: false; error: string; field?: string };

export async function submitHubInterest(input: unknown): Promise<SubmitHubInterestResult> {
  const parsed = hubInterestSignalSchema.safeParse(input);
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

  const { error } = await supabase.from('hub_interest_signals').insert({
    org_type: data.orgType,
    org_name: data.orgName,
    contact_name: data.contactName,
    role_in_org: data.roleInOrg ?? null,
    phone: data.phone,
    email: data.email && data.email !== '' ? data.email : null,
    locality_text: data.localityText,
    expected_members: data.expectedMembers ?? null,
    circles_interested: data.circlesInterested,
    why_text: data.whyText ?? null,
    contact_consent_confirmed: data.contactConsentConfirmed,
    source: data.source,
    referrer_url: referrerUrl,
    utm_source: data.utmSource && data.utmSource !== '' ? data.utmSource : null,
    utm_campaign: data.utmCampaign && data.utmCampaign !== '' ? data.utmCampaign : null,
    user_id: user?.id ?? null,
  });

  if (error) {
    return {
      ok: false,
      error:
        'We could not record your application. Please try again, or reach us on WhatsApp or email below.',
    };
  }

  return { ok: true };
}
