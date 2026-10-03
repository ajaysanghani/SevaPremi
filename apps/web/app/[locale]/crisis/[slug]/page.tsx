import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { HelpAnchor } from '@sevapremi/ui';
import { buildOg } from '@/lib/seo/og';
import { track } from '@sevapremi/analytics';
import { HelplineButton } from './HelplineButton';

export const personas: PersonaKey[] = ['sevapremi', 'expert'];

// Revalidate every 5 min — crisis status changes are infrequent
export const revalidate = 300;

const CATEGORY_LABELS: Record<string, string> = {
  mental_health: 'Mental Health',
  public_health: 'Public Health',
  child_safety: 'Child Safety',
  environmental_disaster: 'Environmental Disaster',
  women_safety: 'Women Safety',
  other: 'Emergency',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;

  const supabase = await createClient();
  const { data: row } = await supabase
    .from('crisis_events')
    .select('title_i18n, category')
    .eq('slug', slug)
    .single();

  if (!row) return { title: 'Crisis · SevaPremi' };

  const titleI18n = row.title_i18n as Record<string, string>;
  const title = titleI18n[locale] ?? titleI18n['en'] ?? 'Crisis Page';

  const og = buildOg({
    type: 'page',
    title: `Crisis: ${title}`,
    locale,
    path: `/crisis/${slug}`,
  });

  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: `/${locale}/crisis/${slug}`,
      languages: {
        'en-IN': `/en/crisis/${slug}`,
      },
    },
    openGraph: {
      title: og.title,
      description: og.description,
      url: og.url,
      type: 'website',
    },
  };
}

export default async function CrisisPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('crisis');

  const supabase = await createClient();
  const { data: row } = await supabase.from('crisis_events').select('*').eq('slug', slug).single();

  if (!row) notFound();

  const titleI18n = row.title_i18n as Record<string, string>;
  const bodyI18n = row.body_md_i18n as Record<string, string>;
  const offRampI18n = row.off_ramp_md_i18n as Record<string, string>;
  const helplines = (row.helplines_jsonb ?? []) as Array<{
    name: string;
    phone: string;
    hours?: string;
  }>;

  const title = titleI18n[locale] ?? titleI18n['en'] ?? '';
  const body = bodyI18n[locale] ?? bodyI18n['en'] ?? '';
  const offRamp = offRampI18n[locale] ?? offRampI18n['en'] ?? '';

  // Fire-and-forget: never block render for analytics
  void track({
    event: 'crisis_page_viewed',
    locale,
    entity_type: 'crisis_event',
    entity_id: row.id as string,
    stage: 'crisis',
    viewer_personas: [],
    crisis_slug: slug,
    category: row.category as string,
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    url: `https://sevapremi.com/${locale}/crisis/${slug}`,
    description: body.slice(0, 160) || undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        {/* Category + closed badge */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
            {CATEGORY_LABELS[row.category as string] ?? (row.category as string).replace(/_/g, ' ')}
          </span>
          {row.closed_at && (
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              {t('closed')}
            </span>
          )}
        </div>

        {/* Title */}
        <h1 className="mb-2 text-2xl font-semibold text-gray-900">
          <HelpAnchor slug="crisis-mode">{title}</HelpAnchor>
        </h1>

        {/* Named editor on shift — named accountability per plan */}
        {row.on_shift_editor_name && (
          <p className="mb-6 text-sm text-gray-500">
            {t('onShift')}:{' '}
            <span className="font-medium text-gray-700">{row.on_shift_editor_name as string}</span>
          </p>
        )}

        {/* Helplines — always at the top */}
        {helplines.length > 0 && (
          <section aria-label={t('helplinesSectionLabel')} className="mb-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
              {t('helplines')}
            </h2>
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100" role="list">
              {helplines.map((hl) => (
                <li
                  key={hl.phone}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <p className="font-medium text-gray-900">{hl.name}</p>
                    {hl.hours && <p className="mt-0.5 text-xs text-gray-500">{hl.hours}</p>}
                  </div>
                  <HelplineButton
                    phone={hl.phone}
                    name={hl.name}
                    slug={slug}
                    entityId={row.id as string}
                    locale={locale}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Body — calm, factual, no anger amplification */}
        {body && (
          <div className="mb-8 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
            {body}
          </div>
        )}

        {/* Off-ramp or closed notice */}
        {row.closed_at ? (
          <div className="rounded-lg border border-gray-100 bg-gray-50 px-5 py-4 text-sm text-gray-600">
            <p className="font-medium text-gray-700">{t('closedTitle')}</p>
            {offRamp && <p className="mt-1">{offRamp}</p>}
          </div>
        ) : (
          offRamp && (
            <div className="rounded-lg border border-gray-100 bg-gray-50 px-5 py-4 text-sm text-gray-600">
              {offRamp}
            </div>
          )
        )}
      </div>
    </>
  );
}
