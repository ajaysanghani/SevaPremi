import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import type { PersonaKey } from '@sevapremi/validators';
import { HelpAnchor } from '@sevapremi/ui';
import { createClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import { SaathiApplicationForm } from './_components/SaathiApplicationForm';

export const personas: PersonaKey[] = ['leader', 'connector'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'saathiApplication.meta' });
  const canonical = `/${locale}/saathi/apply`;
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical,
      languages: {
        'en-IN': '/en/saathi/apply',
      },
    },
    openGraph: {
      title: t('ogTitle'),
      description: t('ogDescription'),
      url: canonical,
      type: 'website',
      locale,
    },
    robots: { index: true, follow: true },
  };
}

export default async function SaathiApplyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'saathiApplication' });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // If a user already has an active application, send them to the dashboard
  // rather than letting them try to submit a duplicate (the unique-index will
  // catch it server-side, but we save them the round trip).
  let hasActive = false;
  if (user) {
    const { data: existing } = await supabase
      .from('saathi_applications')
      .select('id, status')
      .eq('applicant_user_id', user.id)
      .in('status', ['submitted', 'under_review', 'approved', 'completion_requested'])
      .maybeSingle();
    hasActive = Boolean(existing);
  }

  return (
    <div className="bg-white text-gray-900">
      <section className="border-b border-gray-100 bg-gradient-to-b from-indigo-50/50 to-white">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="mb-3 inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-900">
            {t('hero.eyebrow')}
          </p>
          <h1 className="mb-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            <HelpAnchor slug="saathi-application">{t('hero.title')}</HelpAnchor>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
            {t('hero.body')}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!user ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
            <p className="mb-4 text-base font-medium text-amber-900">{t('hero.loginRequired')}</p>
            <Link
              href={`/login?next=/${locale}/saathi/apply`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {t('hero.loginCta')}
            </Link>
          </div>
        ) : hasActive ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-center">
            <p className="mb-2 text-base font-semibold text-emerald-900">{t('error.duplicate')}</p>
            <Link
              href="/saathi/dashboard"
              className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {t('success.dashboardCta')}
            </Link>
          </div>
        ) : (
          <SaathiApplicationForm locale={locale} userId={user.id} userEmail={user.email ?? ''} />
        )}
      </section>
    </div>
  );
}
