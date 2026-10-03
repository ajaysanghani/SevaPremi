import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { HelpAnchor } from '@sevapremi/ui';
import { PROBLEM_CATEGORIES } from '@sevapremi/validators';
import { QueueRow } from './QueueRow';

export const personas: PersonaKey[] = ['expert'];

export const metadata: Metadata = {
  title: 'Verification queue · SevaPremi',
  robots: { index: false, follow: false },
};

const CATEGORY_LABELS: Record<string, string> = {
  waste: 'Waste',
  water: 'Water',
  sanitation: 'Sanitation',
  health: 'Health',
  education: 'Education',
  public_safety: 'Public Safety',
  transport: 'Transport',
  energy: 'Energy',
  housing: 'Housing',
  livelihood: 'Livelihood',
  environment: 'Environment',
  women_safety: 'Women Safety',
  child_welfare: 'Child Welfare',
  governance: 'Governance',
  other: 'Other',
};

const LOCALITY_TYPE_LABELS: Record<string, string> = {
  urban_ward: 'Urban ward',
  rural_village: 'Rural village',
  panchayat: 'Panchayat',
  taluka: 'Taluka',
  district: 'District',
  city: 'City',
  state: 'State',
  national: 'National',
};

type QueueItem = {
  postId: string;
  slug: string;
  title: string;
  summary: string;
  submittedAt: string | null;
  applicableCategories: string[];
  applicableLocalityTypes: string[];
};

export default async function VerificationQueuePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('solutions.adminQueue');

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/admin/verification-queue`);
  }

  // Role check — relies on the SECURITY DEFINER helpers from migration
  // 20260512000010. is_verifier() returns true for verifiers + super_admin;
  // is_content_admin / is_editorial cover the editorial override path.
  const [verifierRes, contentRes, editorialRes] = await Promise.all([
    supabase.rpc('is_verifier'),
    supabase.rpc('is_content_admin'),
    supabase.rpc('is_editorial'),
  ]);
  const isAuthorised = Boolean(
    verifierRes.data === true || contentRes.data === true || editorialRes.data === true,
  );

  if (!isAuthorised) {
    // Avoid revealing the queue exists to unauthorised users.
    redirect(`/${locale}`);
  }

  const { category: categoryFilter } = await searchParams;
  const activeCategory =
    categoryFilter && (PROBLEM_CATEGORIES as readonly string[]).includes(categoryFilter)
      ? categoryFilter
      : '';

  // RLS reviewer SELECT policy lets verifier/editorial read in_review rows.
  // Sort oldest-submitted first so the queue self-prioritises by age. Limit
  // 50 per page — the queue rarely exceeds this in practice; PR 7 polish
  // will add proper pagination if needed.
  const query = supabase
    .from('content')
    .select(
      `
      id, slug, created_at,
      post_i18n:content_i18n ( locale, title, body:body_md ),
      solution_blueprint_details!solution_blueprint_details_content_id_fkey (
        status:workflow_state,
        submitted_for_review_at,
        methodology_md,
        materials_required,
        estimated_duration_days,
        estimated_cost_inr_min,
        estimated_cost_inr_max,
        estimated_volunteers_min
      )
    `,
    )
    .eq('type', 'solution_blueprint')
    .limit(50);

  // v2 solution_blueprint_details dropped applicable_categories — the category dropdown
  // no longer filters until category is reinstated via content.category_id.

  const { data: rows } = await query;

  const items: QueueItem[] = ((rows ?? []) as unknown as Array<Record<string, unknown>>).flatMap(
    (row) => {
      const detail = Array.isArray(row.solution_blueprint_details)
        ? (row.solution_blueprint_details[0] as Record<string, unknown> | undefined)
        : (row.solution_blueprint_details as Record<string, unknown> | undefined);

      if (!detail || detail.status !== 'in_review') return [];

      const i18nList = Array.isArray(row.post_i18n)
        ? (row.post_i18n as Array<{ locale: string; title: string; body: string }>)
        : row.post_i18n
          ? [row.post_i18n as { locale: string; title: string; body: string }]
          : [];
      const i18n = i18nList.find((x) => x.locale === locale) ??
        i18nList.find((x) => x.locale === 'en') ??
        i18nList[0] ?? { title: '', body: '' };

      return [
        {
          postId: row.id as string,
          slug: row.slug as string,
          title: i18n.title ?? '',
          summary: (i18n.body ?? '').slice(0, 320),
          submittedAt: (detail.submitted_for_review_at as string | null) ?? null,
          applicableCategories: (detail.applicable_categories as string[]) ?? [],
          applicableLocalityTypes: (detail.applicable_locality_types as string[]) ?? [],
        },
      ];
    },
  );

  // Oldest-submitted first.
  items.sort((a, b) => {
    const aTime = a.submittedAt ?? '';
    const bTime = b.submittedAt ?? '';
    return aTime.localeCompare(bTime);
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="mb-1 text-2xl font-semibold text-gray-900">
          <HelpAnchor slug="verification-queue">{t('title')}</HelpAnchor>
        </h1>
        <p className="text-sm text-gray-500">{t('description')}</p>
      </div>

      {/* Filter */}
      <form method="GET" className="mb-6 flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="queue-category-filter">
          {t('filterByCategory')}
        </label>
        <select
          id="queue-category-filter"
          name="category"
          defaultValue={activeCategory}
          className="rounded-full border border-gray-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="">{t('filterAll')}</option>
          {PROBLEM_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat] ?? cat}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
        >
          {t('filterApply')}
        </button>
        <span className="text-xs text-gray-500">{t('countLabel', { count: items.length })}</span>
      </form>

      {/* Empty state */}
      {items.length === 0 ? (
        <div className="flex min-h-[30vh] flex-col items-center justify-center rounded-lg border border-dashed border-gray-200 py-16 text-center">
          <p className="mb-2 text-sm font-medium text-gray-700">{t('emptyTitle')}</p>
          <p className="max-w-md text-sm text-gray-500">{t('emptyBody')}</p>
        </div>
      ) : (
        <ul className="space-y-4" role="list">
          {items.map((item) => (
            <li key={item.postId} className="rounded-lg border border-gray-100 bg-white p-5">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/solution-blueprints/${item.slug}`}
                    className="block text-base font-semibold text-gray-900 hover:text-indigo-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
                  >
                    {item.title}
                  </Link>
                  {item.submittedAt && (
                    <p className="mt-0.5 text-xs text-gray-500">
                      {t('submittedAt', {
                        when: new Date(item.submittedAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        }),
                      })}
                    </p>
                  )}
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                  {t('inReviewBadge')}
                </span>
              </div>

              {item.summary && (
                <p className="mb-3 line-clamp-3 text-sm text-gray-700">{item.summary}</p>
              )}

              <div className="mb-4 flex flex-wrap gap-1.5">
                {item.applicableCategories.map((cat) => (
                  <span
                    key={`cat-${cat}`}
                    className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
                  >
                    {CATEGORY_LABELS[cat] ?? cat}
                  </span>
                ))}
                {item.applicableLocalityTypes.map((lt) => (
                  <span
                    key={`lt-${lt}`}
                    className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700"
                  >
                    {LOCALITY_TYPE_LABELS[lt] ?? lt.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>

              <QueueRow postId={item.postId} slug={item.slug} locale={locale} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
