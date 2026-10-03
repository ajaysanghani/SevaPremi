import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { formatPaise } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Blueprint orders',
  robots: { index: false, follow: false },
};

const ORDER_STATUS_CLASSES: Record<string, string> = {
  created: 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]',
  paid: 'bg-emerald-100 text-emerald-900',
  failed: 'bg-rose-100 text-rose-900',
  refunded: 'bg-amber-100 text-amber-900',
};

const SPLIT_STATUS_CLASSES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  transferred: 'bg-emerald-50 text-emerald-700',
  failed: 'bg-rose-50 text-rose-700',
};

const PAYEE_LABELS: Record<string, string> = {
  designer: 'Designer',
  ngo: 'NGO (80G)',
  platform: 'SevaPremi',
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

type SplitRow = {
  payee_kind: string;
  amount_paise: number;
  status: string;
  transfer_ref: string | null;
};

type OrderRow = {
  id: string;
  order_no: string;
  blueprint_content_id: string;
  amount_paise: number;
  designer_amount_paise: number;
  ngo_amount_paise: number;
  platform_amount_paise: number;
  status: string;
  promo_code: string | null;
  razorpay_payment_id: string | null;
  created_at: string;
  blueprint_payment_splits: SplitRow[] | SplitRow | null;
};

const ORDER_STATUSES = ['created', 'paid', 'failed', 'refunded'] as const;

export default async function AdminBlueprintOrdersPage({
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

  const admin = await createAdminClient();

  let query = admin
    .from('blueprint_orders')
    .select(
      `id, order_no, blueprint_content_id, amount_paise, designer_amount_paise, ngo_amount_paise, platform_amount_paise, status, promo_code, razorpay_payment_id, created_at,
       blueprint_payment_splits ( payee_kind, amount_paise, status, transfer_ref )`,
    )
    .order('created_at', { ascending: false })
    .limit(200);

  if (statusFilter && (ORDER_STATUSES as readonly string[]).includes(statusFilter)) {
    query = query.eq('status', statusFilter);
  }

  const { data: ordersRaw } = await query;
  const orders = (ordersRaw ?? []) as OrderRow[];

  // Fetch English titles for all unique blueprint ids in one query
  const ids = [...new Set(orders.map((o) => o.blueprint_content_id))];
  let titleMap: Record<string, string> = {};
  if (ids.length > 0) {
    const { data: i18nRaw } = await admin
      .from('content_i18n')
      .select('content_id, title')
      .in('content_id', ids)
      .eq('locale', 'en');
    titleMap = Object.fromEntries(
      ((i18nRaw ?? []) as { content_id: string; title: string }[]).map((c) => [
        c.content_id,
        c.title,
      ]),
    );
  }

  const totalPaid = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + o.amount_paise, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Sub-nav */}
      <nav aria-label="Blueprint admin sections" className="flex flex-wrap gap-4 text-sm">
        <Link
          href="/admin/blueprints"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          Listings
        </Link>
        <span className="font-semibold text-[rgb(var(--foreground))]">Orders</span>
        <Link
          href="/admin/blueprints/payouts"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          KYC / Payouts
        </Link>
        <Link
          href="/admin/blueprints/collections"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          Collections
        </Link>
      </nav>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Blueprint orders
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Purchase records with Razorpay Route split and settlement status.
        {totalPaid > 0 && (
          <span className="ml-2 font-medium text-emerald-700">
            Confirmed GMV: {formatPaise(totalPaid)}
          </span>
        )}
      </p>

      {/* Status filter tabs */}
      <nav aria-label="Filter by order status" className="mt-6 flex flex-wrap gap-2">
        <Link
          href={{ pathname: '/admin/blueprints/orders' }}
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            !statusFilter
              ? 'bg-emerald-700 text-white'
              : 'bg-[rgb(var(--muted))] text-[rgb(var(--foreground))]'
          }`}
        >
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={{ pathname: '/admin/blueprints/orders', query: { status: s } }}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              statusFilter === s
                ? 'bg-emerald-700 text-white'
                : 'bg-[rgb(var(--muted))] text-[rgb(var(--foreground))]'
            }`}
          >
            {s}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-[rgb(var(--border))] p-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
          No orders{statusFilter ? ` with status "${statusFilter}"` : ''} yet.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((o) => {
            const splits = Array.isArray(o.blueprint_payment_splits)
              ? o.blueprint_payment_splits
              : o.blueprint_payment_splits
                ? [o.blueprint_payment_splits as SplitRow]
                : [];
            const title = titleMap[o.blueprint_content_id];

            return (
              <article
                key={o.id}
                className="rounded-xl border border-[rgb(var(--border))] p-4"
                aria-label={`Order ${o.order_no}`}
              >
                {/* Order header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-[rgb(var(--foreground))]">
                        #{o.order_no}
                      </span>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                          ORDER_STATUS_CLASSES[o.status] ?? 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {o.status}
                      </span>
                      {o.promo_code && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                          {o.promo_code}
                        </span>
                      )}
                    </div>
                    {title && (
                      <p className="mt-0.5 text-sm text-[rgb(var(--muted-foreground))]">{title}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-[rgb(var(--foreground))]">
                      {formatPaise(o.amount_paise)}
                    </p>
                    <p className="text-xs text-[rgb(var(--muted-foreground))]">
                      {fmtDate(o.created_at)}
                    </p>
                  </div>
                </div>

                {/* 3-way split grid */}
                <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[rgb(var(--border))] pt-3">
                  {(['designer', 'ngo', 'platform'] as const).map((kind) => {
                    const split = splits.find((s) => s.payee_kind === kind);
                    const snapshotAmt =
                      kind === 'designer'
                        ? o.designer_amount_paise
                        : kind === 'ngo'
                          ? o.ngo_amount_paise
                          : o.platform_amount_paise;
                    return (
                      <div key={kind}>
                        <dt className="text-xs font-medium text-[rgb(var(--muted-foreground))]">
                          {PAYEE_LABELS[kind]}
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-[rgb(var(--foreground))]">
                          {formatPaise(snapshotAmt ?? 0)}
                        </dd>
                        {split ? (
                          <span
                            className={`mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                              SPLIT_STATUS_CLASSES[split.status] ?? 'bg-gray-50 text-gray-600'
                            }`}
                          >
                            {split.status}
                            {split.transfer_ref ? ` · ${split.transfer_ref.slice(0, 10)}…` : null}
                          </span>
                        ) : kind !== 'platform' ? (
                          <span className="mt-0.5 inline-block text-[10px] text-[rgb(var(--muted-foreground))]">
                            no split record
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </dl>

                {o.razorpay_payment_id && (
                  <p className="mt-2 text-[11px] text-[rgb(var(--muted-foreground))]">
                    Razorpay payment: {o.razorpay_payment_id}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
