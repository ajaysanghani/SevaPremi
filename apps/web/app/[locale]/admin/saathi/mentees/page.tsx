import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — My mentees',
  robots: { index: false, follow: false },
};

const STATUS_CLASSES: Record<string, string> = {
  approved: 'bg-emerald-100 text-emerald-900',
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

export default async function AdminSaathiMenteesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'saathiAdminMentees' });
  const tStatus = await getTranslations({
    locale,
    namespace: 'saathiAdminApplications.status',
  });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  // RLS allows admins (saathi_admin / content_admin / editorial) to SELECT
  // any application. Filtering by mentor_user_id = auth.uid() narrows to
  // "applications where I am the mentor". Non-admins see only their own
  // applications via RLS — and applicant rows have null mentor_user_id at
  // submit time, so the eq filter naturally returns 0 rows for them.
  const { data: applications } = await supabase
    .from('saathi_applications')
    .select(
      'id, status, legal_full_name, locality_text, approved_duration_months, approved_hours_per_week, hours_logged, completion_requested_at, completion_approved_at, completion_certificate_id, created_at',
    )
    .eq('mentor_user_id', user.id)
    .order('completion_requested_at', { ascending: true, nullsFirst: false })
    .limit(200);

  const awaitingSignoff = applications?.filter((a) => a.status === 'completion_requested') ?? [];
  const active = applications?.filter((a) => a.status === 'approved') ?? [];
  const completed = applications?.filter((a) => a.status === 'completed') ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('lead')}</p>
      </header>

      {/* Awaiting completion sign-off — top of page; this is the action queue */}
      <Section
        title={t('sections.awaiting')}
        emptyText={t('empty.awaiting')}
        items={awaitingSignoff}
        renderRight={(a) => (
          <span className="text-xs text-amber-900">
            {t('hoursLogged', { hours: a.hours_logged ?? 0 })}
          </span>
        )}
        statusLabel={(a) => tStatus(a.status)}
        locale={locale}
      />

      {/* Active fellowships */}
      <Section
        title={t('sections.active')}
        emptyText={t('empty.active')}
        items={active}
        renderRight={(a) => (
          <span className="text-xs text-gray-500">
            {t('term', {
              months: a.approved_duration_months ?? 0,
              hours: a.approved_hours_per_week ?? 0,
            })}
          </span>
        )}
        statusLabel={(a) => tStatus(a.status)}
        locale={locale}
      />

      {/* Completed */}
      <Section
        title={t('sections.completed')}
        emptyText={t('empty.completed')}
        items={completed}
        renderRight={(a) => (
          <span className="font-mono text-xs text-emerald-900">
            {a.completion_certificate_id ?? '—'}
          </span>
        )}
        statusLabel={(a) => tStatus(a.status)}
        locale={locale}
      />
    </div>
  );
}

type Application = {
  id: string;
  status: string;
  legal_full_name: string;
  locality_text: string;
  approved_duration_months: number | null;
  approved_hours_per_week: number | null;
  hours_logged: number | null;
  completion_requested_at: string | null;
  completion_approved_at: string | null;
  completion_certificate_id: string | null;
  created_at: string;
};

function Section({
  title,
  emptyText,
  items,
  renderRight,
  statusLabel,
  locale,
}: {
  title: string;
  emptyText: string;
  items: Application[];
  renderRight: (a: Application) => React.ReactNode;
  statusLabel: (a: Application) => string;
  locale: string;
}) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-base font-semibold text-gray-700">
        {title} {items.length > 0 ? <span className="text-gray-400">({items.length})</span> : null}
      </h2>
      {items.length === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
          {items.map((a) => (
            <li key={a.id}>
              <Link
                href={`/admin/saathi/applications/${a.id}`}
                className="flex flex-col gap-2 px-4 py-3 hover:bg-gray-50 sm:flex-row sm:items-center sm:gap-4"
              >
                <span
                  className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    STATUS_CLASSES[a.status] ?? 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {statusLabel(a)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">{a.legal_full_name}</p>
                  <p className="truncate text-xs text-gray-500">{a.locality_text}</p>
                </div>
                <div className="flex shrink-0 flex-col text-xs text-gray-500 sm:items-end">
                  {renderRight(a)}
                  <time dateTime={a.created_at}>{fmtDate(a.created_at, locale)}</time>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
