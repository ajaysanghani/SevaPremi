import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { BlueprintPayoutAccountSafe, PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { KycReviewActions } from './_components/KycReviewActions';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Blueprint payout KYC',
  robots: { index: false, follow: false },
};

const STATUSES = ['pending', 'under_review', 'activated', 'rejected'] as const;

const STATUS_CLASSES: Record<string, string> = {
  pending: 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]',
  under_review: 'bg-amber-100 text-amber-900',
  activated: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-rose-100 text-rose-900',
};

function fmtDate(value: string | null): string {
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

export default async function AdminBlueprintPayoutsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale } = await params;
  const { status: statusFilter } = await searchParams;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  if (!(await isContentAdmin(supabase, user.id))) redirect(`/${locale}`);

  // Read PII through the redacted _safe view (last4 masked).
  let query = supabase
    .from('razorpay_linked_accounts_safe')
    .select(
      'id, owner_kind, owner_id, account_holder_name, pan_last4, bank_account_last4, bank_ifsc, razorpay_account_id, kyc_status, status, kyc_submitted_at',
    )
    .in('owner_kind', ['designer', 'ngo'])
    .order('kyc_submitted_at', { ascending: false, nullsFirst: false })
    .limit(200);
  if (statusFilter && (STATUSES as readonly string[]).includes(statusFilter)) {
    query = query.eq('kyc_status', statusFilter);
  }
  const { data } = await query;
  const accounts = (data ?? []) as BlueprintPayoutAccountSafe[];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Blueprint payout KYC
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Review designer and NGO payout accounts. Activating links the Razorpay Route sub-account so
        the payee can receive their share of Blueprint sales.
      </p>

      <nav aria-label="Filter by KYC status" className="mt-6 flex flex-wrap gap-2">
        <Link
          href={{ pathname: '/admin/blueprints/payouts' }}
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            !statusFilter
              ? 'bg-emerald-700 text-white'
              : 'bg-[rgb(var(--muted))] text-[rgb(var(--foreground))]'
          }`}
        >
          All
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={{ pathname: '/admin/blueprints/payouts', query: { status: s } }}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              statusFilter === s
                ? 'bg-emerald-700 text-white'
                : 'bg-[rgb(var(--muted))] text-[rgb(var(--foreground))]'
            }`}
          >
            {s.replace('_', ' ')}
          </Link>
        ))}
      </nav>

      {accounts.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-[rgb(var(--border))] p-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
          No payout accounts{statusFilter ? ` with status “${statusFilter}”` : ''} yet.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] text-left text-xs uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                <th className="py-2 pr-4">Payee</th>
                <th className="py-2 pr-4">Bank</th>
                <th className="py-2 pr-4">KYC</th>
                <th className="py-2 pr-4">Submitted</th>
                <th className="py-2">Review</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} className="border-b border-[rgb(var(--border))] align-top">
                  <td className="py-3 pr-4">
                    <div className="font-medium text-[rgb(var(--foreground))]">
                      {a.account_holder_name ?? '—'}
                    </div>
                    <div className="text-xs uppercase text-[rgb(var(--muted-foreground))]">
                      {a.owner_kind}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-xs text-[rgb(var(--muted-foreground))]">
                    <div>{a.bank_ifsc ?? '—'}</div>
                    <div>
                      A/C ••{a.bank_account_last4 ?? '—'} · PAN {a.pan_last4 ?? '—'}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_CLASSES[a.kyc_status] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {a.kyc_status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-[rgb(var(--muted-foreground))]">
                    {fmtDate(a.kyc_submitted_at)}
                  </td>
                  <td className="py-3">
                    <KycReviewActions accountId={a.id} kycStatus={a.kyc_status} locale={locale} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
