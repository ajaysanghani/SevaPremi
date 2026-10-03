import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { canAccessAdminUnit } from '@/lib/auth/roles';
import { MerchantReviewActions } from './_components/MerchantReviewActions';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Sahayog Bazaar merchants',
  robots: { index: false, follow: false },
};

const STATUSES = ['submitted', 'under_review', 'approved', 'suspended', 'rejected'] as const;

const STATUS_CLASSES: Record<string, string> = {
  submitted: 'bg-blue-100 text-blue-900',
  under_review: 'bg-amber-100 text-amber-900',
  approved: 'bg-emerald-100 text-emerald-900',
  suspended: 'bg-amber-100 text-amber-900',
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

type MerchantRow = {
  id: string;
  slug: string;
  display_name: string;
  status: string;
  gstin: string | null;
  created_at: string;
};

export default async function AdminSahayogBazaarPage({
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
  if (!(await canAccessAdminUnit(supabase, 'sevashop'))) redirect(`/${locale}`);

  let query = supabase
    .from('merchants')
    .select('id, slug, display_name, status, gstin, created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (statusFilter && (STATUSES as readonly string[]).includes(statusFilter)) {
    query = query.eq('status', statusFilter);
  }
  const { data } = await query;
  const merchants = (data ?? []) as MerchantRow[];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav aria-label="Sahayog Bazaar admin" className="flex gap-4 text-sm">
        <span className="font-semibold text-[rgb(var(--foreground))]">Merchants</span>
        <Link
          href="/admin/sahayog-bazaar/products"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          Products
        </Link>
      </nav>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Sahayog Bazaar — merchants
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Review EcoMerchant applications and manage merchant status.
      </p>

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        <Link
          href={{ pathname: '/admin/sahayog-bazaar' }}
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
            href={{ pathname: '/admin/sahayog-bazaar', query: { status: s } }}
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

      {merchants.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-[rgb(var(--border))] p-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
          No merchants{statusFilter ? ` with status “${statusFilter}”` : ''} yet.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] text-left text-xs uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                <th className="py-2 pr-4">Merchant</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">GSTIN</th>
                <th className="py-2 pr-4">Applied</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {merchants.map((m) => (
                <tr key={m.id} className="border-b border-[rgb(var(--border))] align-top">
                  <td className="py-3 pr-4">
                    <div className="font-medium text-[rgb(var(--foreground))]">
                      {m.display_name}
                    </div>
                    <div className="text-xs text-[rgb(var(--muted-foreground))]">{m.slug}</div>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_CLASSES[m.status] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {m.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-[rgb(var(--muted-foreground))]">
                    {m.gstin ?? '—'}
                  </td>
                  <td className="py-3 pr-4 text-xs text-[rgb(var(--muted-foreground))]">
                    {fmtDate(m.created_at)}
                  </td>
                  <td className="py-3">
                    <MerchantReviewActions merchantId={m.id} status={m.status} />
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
