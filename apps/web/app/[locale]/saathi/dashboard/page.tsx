import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { WithdrawButton } from './_components/WithdrawButton';
import { RequestCompletionPanel } from './_components/RequestCompletionPanel';

export const personas: PersonaKey[] = ['leader', 'connector'];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'saathiDashboard.meta' });
  return {
    title: t('title'),
    description: t('description'),
    robots: { index: false, follow: false },
  };
}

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

export default async function SaathiDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'saathiDashboard' });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-8 text-center">
          <h1 className="mb-3 text-2xl font-semibold text-amber-900">{t('loginRequired.title')}</h1>
          <Link
            href={`/login?next=/${locale}/saathi/dashboard`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800"
          >
            {t('loginRequired.cta')}
          </Link>
        </div>
      </div>
    );
  }

  const { data: applications } = await supabase
    .from('saathi_applications')
    .select(
      'id, status, proposed_duration_months, proposed_hours_per_week, approved_duration_months, approved_hours_per_week, mentor_user_id, rejection_reason, offer_letter_path, completion_certificate_id, created_at',
    )
    .eq('applicant_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5);

  const current = applications?.find((a) =>
    ['submitted', 'under_review', 'approved', 'completion_requested', 'completed'].includes(
      a.status,
    ),
  );
  const past = (applications ?? []).filter((a) => a !== current);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <h1 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">{t('title')}</h1>
      <p className="mb-10 text-base text-gray-600">{t('lead')}</p>

      {!current && past.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
          <p className="mb-2 text-base font-semibold text-gray-900">{t('noApplication.title')}</p>
          <p className="mb-6 text-sm text-gray-600">{t('noApplication.body')}</p>
          <Link
            href="/saathi/apply"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-indigo-900 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800"
          >
            {t('noApplication.cta')}
          </Link>
        </div>
      ) : null}

      {current ? (
        <article className="mb-10 rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                STATUS_CLASSES[current.status] ?? 'bg-gray-100 text-gray-700'
              }`}
            >
              {t(`status.${current.status}`)}
            </span>
            <time className="text-xs text-gray-500" dateTime={current.created_at}>
              {fmtDate(current.created_at, locale)}
            </time>
          </header>

          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium text-gray-500">{t('fields.proposedDurationMonths')}</dt>
              <dd className="text-gray-900">
                {t('duration.months', { count: current.proposed_duration_months })}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-gray-500">{t('fields.proposedHoursPerWeek')}</dt>
              <dd className="text-gray-900">
                {t('hours.perWeek', { count: current.proposed_hours_per_week })}
              </dd>
            </div>
            {current.approved_duration_months ? (
              <div>
                <dt className="font-medium text-gray-500">{t('fields.approvedDurationMonths')}</dt>
                <dd className="text-gray-900">
                  {t('duration.months', { count: current.approved_duration_months })}
                </dd>
              </div>
            ) : null}
            {current.approved_hours_per_week ? (
              <div>
                <dt className="font-medium text-gray-500">{t('fields.approvedHoursPerWeek')}</dt>
                <dd className="text-gray-900">
                  {t('hours.perWeek', { count: current.approved_hours_per_week })}
                </dd>
              </div>
            ) : null}
          </dl>

          {/* Offer-letter download */}
          {current.status === 'approved' || current.status === 'completion_requested' ? (
            <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-semibold">{t('offerLetter.title')}</p>
              {current.offer_letter_path ? (
                <a
                  href={`/${locale}/saathi/dashboard/${current.id}/offer-letter`}
                  className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  {t('offerLetter.download')}
                </a>
              ) : (
                <p className="mt-1">{t('offerLetter.pending')}</p>
              )}
            </div>
          ) : null}

          {/* Request completion (applicant action) */}
          {current.status === 'approved' ? (
            <div className="mt-6">
              <RequestCompletionPanel applicationId={current.id} />
            </div>
          ) : null}

          {/* Awaiting mentor sign-off */}
          {current.status === 'completion_requested' ? (
            <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">{t('awaitingMentor.title')}</p>
              <p className="mt-1">{t('awaitingMentor.body')}</p>
            </div>
          ) : null}

          {current.status === 'completed' && current.completion_certificate_id ? (
            <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-semibold">{t('certificate.title')}</p>
              <a
                href={`/${locale}/saathi/dashboard/${current.id}/certificate`}
                className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                {t('certificate.download')}
              </a>
            </div>
          ) : null}

          {/* Withdraw — only when reviewer has not approved yet. */}
          {(current.status === 'submitted' || current.status === 'under_review') && (
            <div className="mt-8 rounded-md border border-gray-200 bg-gray-50 p-4">
              <p className="mb-1 text-sm font-semibold text-gray-900">{t('withdraw.title')}</p>
              <p className="mb-3 text-sm text-gray-600">{t('withdraw.body')}</p>
              <WithdrawButton applicationId={current.id} />
            </div>
          )}
        </article>
      ) : null}

      {past.length > 0 ? (
        <section>
          <h2 className="mb-3 text-base font-semibold text-gray-700">Past applications</h2>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100 bg-white">
            {past.map((a) => (
              <li key={a.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div className="flex flex-col gap-1">
                  <span
                    className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                      STATUS_CLASSES[a.status] ?? 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {t(`status.${a.status}`)}
                  </span>
                  {a.rejection_reason ? (
                    <span className="text-xs text-gray-500">
                      {t('fields.rejectionReason')}: {a.rejection_reason}
                    </span>
                  ) : null}
                </div>
                <time className="text-xs text-gray-500" dateTime={a.created_at}>
                  {fmtDate(a.created_at, locale)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
