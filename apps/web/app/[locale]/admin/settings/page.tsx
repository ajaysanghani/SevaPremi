import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import type { PersonaKey, UpdateMeterSettings, MeterLimits } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_METER_SETTINGS } from '@/lib/meter/settings';
import { MeterSettingsForm } from './_components/MeterSettingsForm';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Settings | SevaPremi',
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?returnTo=/${locale}/admin/settings`);

  // Super-admin only — this writes a platform-wide kill switch.
  const { data: roles } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', user.id)
    .is('revoked_at', null)
    .eq('role', 'super_admin')
    .limit(1);
  if (!roles || roles.length === 0) redirect(`/${locale}`);

  // Read the stored values (public.meter.* keys are anon-readable).
  const { data: rows } = await supabase
    .from('app_settings')
    .select('key, value')
    .like('key', 'public.meter.%');
  const map = new Map((rows ?? []).map((r) => [r.key as string, r.value]));

  const enabled =
    typeof map.get('public.meter.enabled') === 'boolean'
      ? (map.get('public.meter.enabled') as boolean)
      : DEFAULT_METER_SETTINGS.enabled;
  const limits =
    (map.get('public.meter.limits') as MeterLimits | undefined) ?? DEFAULT_METER_SETTINGS.limits;

  const defaults: UpdateMeterSettings = {
    enabled,
    guest_daily: limits.guest.daily,
    guest_per_class: limits.guest.per_class ?? 0,
    registered_daily: limits.registered.daily,
    registered_per_class: limits.registered.per_class ?? 0,
    paid_daily: limits.paid.daily,
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Page metering — <em>stop scrolling, start solving</em>. Daily browsing limits per tier;
        over-limit visitors see a warm upgrade nudge. Verified search-engine and social crawlers are
        always exempt.
      </p>

      <div className="mt-6">
        <MeterSettingsForm defaults={defaults} />
      </div>
    </div>
  );
}
