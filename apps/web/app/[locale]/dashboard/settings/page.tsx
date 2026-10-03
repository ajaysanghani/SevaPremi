import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { DashboardSettingsPanel } from './_components/DashboardSettingsPanel';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Settings — SevaPremi',
  description: 'Manage your locality, language, theme, and account preferences.',
  robots: { index: false, follow: false },
};

export default async function DashboardSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'dashboard.settings' });

  return (
    <section
      aria-labelledby="dashboard-settings-heading"
      className="rounded-2xl border border-[rgb(var(--border))] bg-white p-6 shadow-sm sm:p-8"
    >
      <header>
        <h2
          id="dashboard-settings-heading"
          className="text-xl font-semibold tracking-tight text-gray-900"
        >
          {t('heading')}
        </h2>
        <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">{t('body')}</p>
      </header>

      <div className="mt-6">
        <DashboardSettingsPanel />
      </div>
    </section>
  );
}
