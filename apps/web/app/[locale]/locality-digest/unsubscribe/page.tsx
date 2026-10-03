import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { createAdminClient } from '@/lib/supabase/server';
import { track } from '@sevapremi/analytics';

export const personas: PersonaKey[] = ['sevapremi'];

// Force-dynamic so the DB write happens on each real visit, not during ISR
export const dynamic = 'force-dynamic';

export default async function UnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  const { token } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations('localityDigest.unsubscribe');

  let ok = false;

  if (token && token.length >= 16) {
    const admin = await createAdminClient();
    const { data: row } = await admin
      .from('locality_digest_subscribers')
      .select('id, locale, locality_id')
      .eq('unsubscribe_token', token)
      .eq('status', 'active')
      .maybeSingle();

    if (row) {
      const { error } = await admin
        .from('locality_digest_subscribers')
        .update({ status: 'cancelled' })
        .eq('unsubscribe_token', token);

      if (!error) {
        ok = true;
        void track({
          event: 'locality_digest_unsubscribed',
          locale: (row.locale as string | null) ?? locale,
          entity_type: 'locality_digest',
          entity_id: (row.locality_id as string | null) ?? 'global',
          stage: 'awareness',
          viewer_personas: [],
        });
      }
    }
  }

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-lg font-semibold text-gray-900">{ok ? t('title') : t('errorTitle')}</p>
      <p className="max-w-sm text-sm text-gray-600">{ok ? t('successBody') : t('errorBody')}</p>
      <Link
        href="/"
        className="mt-2 rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
      >
        {t('backToHome')}
      </Link>
    </div>
  );
}
