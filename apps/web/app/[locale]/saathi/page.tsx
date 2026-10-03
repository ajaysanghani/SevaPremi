import type { Metadata } from 'next';
import Image from 'next/image';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { Award, MapPin, ShieldCheck, Search, Sparkles } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';

export const personas: PersonaKey[] = ['sevapremi', 'donor', 'leader'];

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'saathiRoster.meta' });
  const canonical = `/${locale}/saathi`;
  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical,
      languages: {
        'en-IN': '/en/saathi',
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

type RosterRow = {
  application_id: string;
  legal_full_name: string;
  locality_text: string;
  approved_duration_months: number | null;
  approved_hours_per_week: number | null;
  hours_logged: number | null;
  status: string;
  mentor_username: string | null;
  completion_certificate_id: string | null;
  completion_approved_at: string | null;
  approved_at: string | null;
  photo_path: string | null;
};

const STATUS_CLASSES: Record<string, string> = {
  approved: 'bg-indigo-100 text-indigo-900',
  completion_requested: 'bg-amber-100 text-amber-900',
  completed: 'bg-emerald-100 text-emerald-900',
};

function fmtMonth(value: string | null, locale: string): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return value;
  }
}

export default async function SaathiRosterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const { q: rawQ } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'saathiRoster' });

  const supabase = await createClient();
  const { data: rosterData } = await supabase.rpc('saathi_roster_view');
  const all: RosterRow[] = Array.isArray(rosterData) ? (rosterData as RosterRow[]) : [];

  // Free-text locality + name filter (until P2.2 polygons land).
  const q = (rawQ ?? '').trim().toLowerCase();
  const rows = q
    ? all.filter(
        (r) =>
          r.locality_text.toLowerCase().includes(q) || r.legal_full_name.toLowerCase().includes(q),
      )
    : all;

  const completedCount = all.filter((r) => r.status === 'completed').length;
  const activeCount = all.filter(
    (r) => r.status === 'approved' || r.status === 'completion_requested',
  ).length;

  // JSON-LD ItemList of Person — completed Saathis only (most public).
  const completedRows = all.filter((r) => r.status === 'completed');
  const jsonLd =
    completedRows.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: t('meta.title'),
          itemListElement: completedRows.slice(0, 25).map((r, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'Person',
              name: r.legal_full_name,
              homeLocation: r.locality_text,
              award: r.completion_certificate_id
                ? `SevaPremi Saathi · ${r.completion_certificate_id}`
                : 'SevaPremi Saathi',
              url: r.completion_certificate_id
                ? `${APP_URL}/verify/saathi/${r.completion_certificate_id}`
                : undefined,
            },
          })),
        }
      : null;

  return (
    <div className="bg-white text-gray-900">
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}

      {/* Hero */}
      <section className="border-b border-gray-100 bg-gradient-to-b from-indigo-50/50 to-white">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="mb-3 inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-900">
            {t('hero.eyebrow')}
          </p>
          <h1 className="mb-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {t('hero.title')}
          </h1>
          <p className="mb-6 max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
            {t('hero.body')}
          </p>
          <div className="flex flex-wrap gap-6 text-sm text-gray-600">
            <span className="inline-flex items-center gap-2">
              <Award className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>
                <strong className="text-gray-900">{completedCount}</strong>{' '}
                {t('hero.completedSuffix')}
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-700" aria-hidden="true" />
              <span>
                <strong className="text-gray-900">{activeCount}</strong> {t('hero.activeSuffix')}
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Search bar */}
      <section className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
          <form
            method="get"
            action={`/${locale}/saathi`}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <label htmlFor="sr-q" className="sr-only">
              {t('search.label')}
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                id="sr-q"
                type="search"
                name="q"
                defaultValue={rawQ ?? ''}
                placeholder={t('search.placeholder')}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 pl-9 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {t('search.cta')}
            </button>
            {q ? (
              <Link
                href="/saathi"
                className="text-sm text-indigo-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
              >
                {t('search.clear')}
              </Link>
            ) : null}
          </form>
        </div>
      </section>

      {/* Roster */}
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-white p-10 text-center">
            <p className="mb-2 text-base font-semibold text-gray-900">
              {q ? t('empty.noMatch') : t('empty.title')}
            </p>
            <p className="mb-6 text-sm text-gray-600">
              {q ? t('empty.noMatchBody') : t('empty.body')}
            </p>
            <Link
              href="/saathi/apply"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              {t('empty.cta')}
            </Link>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((r) => {
              const photoUrl = r.photo_path
                ? supabase.storage.from('user-uploads').getPublicUrl(r.photo_path).data.publicUrl
                : null;
              const since = fmtMonth(r.completion_approved_at ?? r.approved_at, locale);
              return (
                <li
                  key={r.application_id}
                  className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm"
                >
                  <article className="flex flex-col">
                    <div className="relative h-44 bg-gray-100">
                      {photoUrl ? (
                        <Image
                          src={photoUrl}
                          alt={`${r.legal_full_name} — Saathi photo`}
                          fill
                          sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-3xl font-semibold text-gray-400">
                          {r.legal_full_name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span
                        className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_CLASSES[r.status] ?? 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {r.status === 'completed' ? (
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        ) : null}
                        {t(`status.${r.status}`)}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h2 className="mb-1 text-base font-semibold text-gray-900">
                        {r.legal_full_name}
                      </h2>
                      <p className="mb-3 inline-flex items-center gap-1 text-xs text-gray-500">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {r.locality_text}
                      </p>
                      <dl className="mt-auto space-y-1 text-xs text-gray-600">
                        {r.status === 'completed' ? (
                          <>
                            <div className="flex justify-between">
                              <dt>{t('fields.completedOn')}</dt>
                              <dd className="font-medium text-gray-800">{since}</dd>
                            </div>
                            {r.hours_logged != null ? (
                              <div className="flex justify-between">
                                <dt>{t('fields.hoursLogged')}</dt>
                                <dd className="font-medium text-gray-800">{r.hours_logged}</dd>
                              </div>
                            ) : null}
                            {r.completion_certificate_id ? (
                              <div className="flex justify-between">
                                <dt>{t('fields.certificate')}</dt>
                                <dd>
                                  <Link
                                    href={`/verify/saathi/${r.completion_certificate_id}`}
                                    className="font-mono text-indigo-700 hover:underline"
                                  >
                                    {r.completion_certificate_id}
                                  </Link>
                                </dd>
                              </div>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <div className="flex justify-between">
                              <dt>{t('fields.activeSince')}</dt>
                              <dd className="font-medium text-gray-800">{since}</dd>
                            </div>
                            {r.approved_duration_months ? (
                              <div className="flex justify-between">
                                <dt>{t('fields.term')}</dt>
                                <dd className="font-medium text-gray-800">
                                  {t('months', { count: r.approved_duration_months })}
                                </dd>
                              </div>
                            ) : null}
                          </>
                        )}
                        {r.mentor_username ? (
                          <div className="flex justify-between">
                            <dt>{t('fields.mentor')}</dt>
                            <dd className="font-medium text-gray-800">@{r.mentor_username}</dd>
                          </div>
                        ) : null}
                      </dl>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* CTA */}
      <section className="border-t border-gray-100 bg-gray-50">
        <div className="mx-auto max-w-3xl px-4 py-10 text-center sm:px-6 lg:px-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-indigo-700">
            {t('joinCta.eyebrow')}
          </p>
          <h2 className="mb-3 text-2xl font-bold tracking-tight text-gray-900">
            {t('joinCta.title')}
          </h2>
          <p className="mb-6 text-sm text-gray-600">{t('joinCta.body')}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/saathi/apply"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              {t('joinCta.applyCta')}
            </Link>
            <Link
              href="/be-a-sevapremi-saathi"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-gray-200 bg-white px-6 py-3 text-sm font-medium text-gray-800 hover:bg-gray-100"
            >
              {t('joinCta.learnCta')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
