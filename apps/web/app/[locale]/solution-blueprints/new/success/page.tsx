import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { CheckCircle2 } from 'lucide-react';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Template submitted',
  robots: { index: false, follow: false },
};

export default async function SolutionBlueprintSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ slug?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('solutions.new.success');
  const { slug } = await searchParams;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:px-6">
      <CheckCircle2 className="mb-4 h-12 w-12 text-green-600" aria-hidden="true" />
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">{t('title')}</h1>
      <p className="mb-6 max-w-md text-sm text-gray-600">{t('description')}</p>

      <ul className="mb-8 max-w-md space-y-2 text-left text-sm text-gray-700">
        <li>• {t('next.aiScreen')}</li>
        <li>• {t('next.verifierReview')}</li>
        <li>• {t('next.publish')}</li>
      </ul>

      <div className="flex flex-wrap justify-center gap-3">
        {slug ? (
          <Link
            href={`/solution-blueprints/${slug}`}
            className="inline-flex min-h-[44px] items-center rounded-md border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {t('viewMyDraft')}
          </Link>
        ) : null}
        <Link
          href="/solution-blueprints"
          className="inline-flex min-h-[44px] items-center rounded-md bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800"
        >
          {t('browseDirectory')}
        </Link>
      </div>
    </div>
  );
}
