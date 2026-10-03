import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import type { PersonaKey } from '@sevapremi/validators';

export const metadata: Metadata = {
  title: 'Editorial Inbox metrics — SevaPremi',
  robots: { index: false, follow: false },
};

export const personas: PersonaKey[] = ['leader', 'expert'];

const SURFACE_LABELS: Record<string, string> = {
  locality_pulse: 'Locality Pulse',
  charter_classifier: 'Charter',
  distress: 'Distress',
  social_drafter: 'Social Drafter',
};

type MetricsRow = {
  surface: string;
  suggestions_30d: number;
  pending_now: number;
  accepted_30d: number;
  rejected_30d: number;
  accept_rate_pct: number | null;
  p50_latency_min: number | null;
  p90_latency_min: number | null;
  total_cost_usd_30d: number | null;
  cost_per_accept_usd: number | null;
};

function formatLatency(min: number | null): string {
  if (min === null || min === undefined) return '—';
  if (min < 60) return `${Math.round(min)} min`;
  const hours = min / 60;
  if (hours < 24) return `${hours.toFixed(1)} h`;
  return `${(hours / 24).toFixed(1)} d`;
}

function formatPct(pct: number | null): string {
  if (pct === null || pct === undefined) return '—';
  return `${Number(pct).toFixed(1)}%`;
}

function formatUsd(usd: number | null, digits = 4): string {
  if (usd === null || usd === undefined) return '—';
  return `$${Number(usd).toFixed(digits)}`;
}

export default async function InboxMetricsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('editorialInbox');

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  // RLS on ai_suggestions (security_invoker view) restricts to editorial.
  // Non-editorial users get an empty array — empty state is the affordance.
  const { data, error } = await supabase
    .from('editorial_inbox_metrics_30d')
    .select('*')
    .order('surface');

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as MetricsRow[];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500">
            <Link href={`/${locale}/admin/inbox`} className="hover:text-gray-800 hover:underline">
              {t('title')}
            </Link>{' '}
            <span aria-hidden="true">/</span>
          </p>
          <h1 className="text-xl font-semibold">{t('metrics.title')}</h1>
          <p className="mt-1 text-sm text-gray-600">{t('metrics.description')}</p>
        </div>
      </header>

      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-gray-300 px-6 py-12 text-center text-sm text-gray-500">
          {t('metrics.empty')}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t('metrics.col.surface')}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {t('metrics.col.suggestions30d')}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {t('metrics.col.pendingNow')}
                </th>
                <th
                  scope="col"
                  className="px-3 py-2 text-right font-medium"
                  title={t('metrics.col.acceptRateHint')}
                >
                  {t('metrics.col.acceptRate')}
                </th>
                <th
                  scope="col"
                  className="px-3 py-2 text-right font-medium"
                  title={t('metrics.col.p50Hint')}
                >
                  {t('metrics.col.p50')}
                </th>
                <th
                  scope="col"
                  className="px-3 py-2 text-right font-medium"
                  title={t('metrics.col.p90Hint')}
                >
                  {t('metrics.col.p90')}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {t('metrics.col.costPerAccept')}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {t('metrics.col.totalCost30d')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.surface} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">
                    {SURFACE_LABELS[r.surface] ?? r.surface}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.suggestions_30d}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {r.pending_now > 0 ? (
                      <span className="font-semibold text-amber-700">{r.pending_now}</span>
                    ) : (
                      <span className="text-gray-500">{r.pending_now}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatPct(r.accept_rate_pct)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatLatency(r.p50_latency_min)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatLatency(r.p90_latency_min)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatUsd(r.cost_per_accept_usd)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatUsd(r.total_cost_usd_30d, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-6 text-xs text-gray-500">{t('metrics.windowNote')}</p>
    </div>
  );
}
