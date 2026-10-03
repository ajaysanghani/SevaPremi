import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { canAccessAdminUnit } from '@/lib/auth/roles';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Saathi applications',
  robots: { index: false, follow: false },
};

const STATUSES = [
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'withdrawn',
  'completion_requested',
  'completed',
  'expired',
] as const;

const STATUS_CLASSES: Record<string, string> = {
  submitted: 'bg-blue-100 text-blue-900',
  under_review: 'bg-amber-100 text-amber-900',
  approved: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-rose-100 text-rose-900',
  withdrawn: 'bg-gray-100 text-gray-700',
  completion_requested: 'bg-amber-100 text-amber-900',
  completed: 'bg-emerald-100 text-emerald-900',
  expired: 'bg-gray-100 text-gray-700',
};

function fmtDate(value: string | null, locale: string): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return value;
  }
}

export default async function AdminSaathiApplicationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale } = await params;
  const { status: statusFilter } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'saathiAdminApplications' });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  if (!(await canAccessAdminUnit(supabase, 'saathi'))) redirect(`/${locale}`);
  let query = supabase
    .from('saathi_applications')
    .select(
      'id, status, legal_full_name, locality_text, proposed_duration_months, proposed_hours_per_week, mentor_user_id, created_at',
    )
    .order('created_at', { ascending: false })
    .limit(100);
  if (statusFilter && (STATUSES as readonly string[]).includes(statusFilter)) {
    query = query.eq('status', statusFilter);
  }
  const { data: applications } = await query;

  // Counts per status for the filter pills (RLS-trimmed for the caller).
  const { data: rawCounts } = await supabase.from('saathi_applications').select('status');
  const counts = STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = (rawCounts ?? []).filter((r) => r.status === s).length;
    return acc;
  }, {});

  const total = applications?.length ?? 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('lead')}</p>
      </header>

      {/* Filter pills */}
      <nav aria-label={t('filterAriaLabel')} className="mb-6 flex flex-wrap gap-2">
        <FilterPill
          locale={locale}
          status={null}
          active={!statusFilter}
          label={t('filters.all')}
          count={Object.values(counts).reduce((a, b) => a + b, 0)}
        />
        {STATUSES.map((s) => (
          <FilterPill
            key={s}
            locale={locale}
            status={s}
            active={statusFilter === s}
            label={t(`status.${s}`)}
            count={counts[s] ?? 0}
          />
        ))}
      </nav>

      {total === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
          {t('empty')}
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
          {applications!.map((app) => (
            <li key={app.id}>
              <Link
                href={`/admin/saathi/applications/${app.id}`}
                className="flex flex-col gap-2 px-4 py-4 hover:bg-gray-50 sm:flex-row sm:items-center sm:gap-4"
              >
                <span
                  className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    STATUS_CLASSES[app.status] ?? 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {t(`status.${app.status}`)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {app.legal_full_name}
                  </p>
                  <p className="truncate text-xs text-gray-500">{app.locality_text}</p>
                </div>
                <div className="flex shrink-0 flex-col text-xs text-gray-500 sm:items-end">
                  <span>
                    {t('proposed', {
                      months: app.proposed_duration_months,
                      hours: app.proposed_hours_per_week,
                    })}
                  </span>
                  <time dateTime={app.created_at}>{fmtDate(app.created_at, locale)}</time>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterPill({
  locale,
  status,
  active,
  label,
  count,
}: {
  locale: string;
  status: string | null;
  active: boolean;
  label: string;
  count: number;
}) {
  const href = status
    ? `/${locale}/admin/saathi/applications?status=${status}`
    : `/${locale}/admin/saathi/applications`;
  return (
    <a
      href={href}
      className={`inline-flex min-h-[36px] items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
        active
          ? 'bg-indigo-900 text-white'
          : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
      }`}
    >
      <span>{label}</span>
      <span
        className={`rounded-full px-1.5 py-0.5 text-[10px] ${
          active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
        }`}
      >
        {count}
      </span>
    </a>
  );
}
