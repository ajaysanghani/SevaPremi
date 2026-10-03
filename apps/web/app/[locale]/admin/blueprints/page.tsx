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
  title: 'Admin — Blueprint sales',
  robots: { index: false, follow: false },
};

const LISTING_STATUS_CLASSES: Record<string, string> = {
  draft: 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]',
  active: 'bg-emerald-100 text-emerald-900',
  archived: 'bg-gray-100 text-gray-700',
};

const PRICING_LABELS: Record<string, string> = {
  free: 'Free',
  fixed: 'Fixed price',
  pwyw: 'Pay what you wish',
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

type ListingRow = {
  blueprint_content_id: string;
  pricing_mode: string;
  price_paise: number | null;
  min_pwyw_paise: number | null;
  ngo_pct: number;
  platform_pct: number;
  designer_pct: number;
  status: string;
  promo_opt_in: boolean;
  created_at: string;
};

export default async function AdminBlueprintsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  if (!(await isContentAdmin(supabase, user.id))) redirect(`/${locale}`);

  const admin = await createAdminClient();

  const { data: listingsRaw } = await admin
    .from('blueprint_listings')
    .select(
      'blueprint_content_id, pricing_mode, price_paise, min_pwyw_paise, ngo_pct, platform_pct, designer_pct, status, promo_opt_in, created_at',
    )
    .order('created_at', { ascending: false })
    .limit(200);

  const listings = (listingsRaw ?? []) as ListingRow[];

  // Fetch slugs + English titles for all listed blueprints (2 queries, no N+1)
  const ids = listings.map((l) => l.blueprint_content_id);
  let contentMap: Record<string, { slug: string; title: string }> = {};
  if (ids.length > 0) {
    const [{ data: contentRaw }, { data: i18nRaw }] = await Promise.all([
      admin.from('content').select('id, slug').in('id', ids),
      admin
        .from('content_i18n')
        .select('content_id, title')
        .in('content_id', ids)
        .eq('locale', 'en'),
    ]);
    const slugMap = Object.fromEntries(
      ((contentRaw ?? []) as { id: string; slug: string }[]).map((c) => [c.id, c.slug]),
    );
    contentMap = Object.fromEntries(
      ((i18nRaw ?? []) as { content_id: string; title: string }[]).map((c) => [
        c.content_id,
        { slug: slugMap[c.content_id] ?? '', title: c.title },
      ]),
    );
  }

  // Order aggregate stats (last 500, enough for dashboard purposes)
  const { data: ordersRaw } = await admin
    .from('blueprint_orders')
    .select('id, amount_paise, status')
    .limit(500);
  const orders = (ordersRaw ?? []) as { id: string; amount_paise: number; status: string }[];
  const confirmedGmv = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + o.amount_paise, 0);
  const ordersByStatus = orders.reduce<Record<string, number>>(
    (acc, o) => ({ ...acc, [o.status]: (acc[o.status] ?? 0) + 1 }),
    {},
  );

  const activeListings = listings.filter((l) => l.status === 'active').length;
  const paidListings = listings.filter((l) => l.pricing_mode !== 'free').length;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Sub-nav */}
      <nav aria-label="Blueprint admin sections" className="flex flex-wrap gap-4 text-sm">
        <span className="font-semibold text-[rgb(var(--foreground))]">Listings</span>
        <Link
          href="/admin/blueprints/orders"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          Orders
        </Link>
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
        Blueprint sales
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Manage blueprint listings, monitor orders and settlement status.
      </p>

      {/* Summary stats */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            { label: 'Active listings', value: String(activeListings) },
            { label: 'Paid listings', value: String(paidListings) },
            { label: 'Total orders', value: String(orders.length) },
            { label: 'Confirmed GMV', value: formatPaise(confirmedGmv) },
          ] as const
        ).map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-[rgb(var(--border))] p-4">
            <dt className="text-xs uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              {label}
            </dt>
            <dd className="mt-1 text-xl font-bold text-[rgb(var(--foreground))]">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Order status chips */}
      {orders.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(ordersByStatus).map(([status, count]) => (
            <Link
              key={status}
              href={{ pathname: '/admin/blueprints/orders', query: { status } }}
              className="rounded-full bg-[rgb(var(--muted))] px-3 py-1 text-xs font-medium text-[rgb(var(--foreground))] hover:opacity-80"
            >
              {status}: {count}
            </Link>
          ))}
        </div>
      )}

      {/* Listings table */}
      <h2 className="mt-8 text-base font-semibold text-[rgb(var(--foreground))]">
        Blueprint listings
      </h2>

      {listings.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-[rgb(var(--border))] p-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
          No blueprint listings yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] text-left text-xs uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                <th scope="col" className="py-2 pr-4">
                  Blueprint
                </th>
                <th scope="col" className="py-2 pr-4">
                  Pricing
                </th>
                <th scope="col" className="py-2 pr-4">
                  Split (D / N / P)
                </th>
                <th scope="col" className="py-2 pr-4">
                  Status
                </th>
                <th scope="col" className="py-2">
                  Listed
                </th>
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => {
                const meta = contentMap[l.blueprint_content_id];
                const priceLabel =
                  l.pricing_mode === 'fixed' && l.price_paise != null
                    ? formatPaise(l.price_paise)
                    : l.pricing_mode === 'pwyw' && l.min_pwyw_paise != null
                      ? `≥ ${formatPaise(l.min_pwyw_paise)}`
                      : l.pricing_mode === 'free'
                        ? 'Free'
                        : '—';
                return (
                  <tr
                    key={l.blueprint_content_id}
                    className="border-b border-[rgb(var(--border))] align-top"
                  >
                    <td className="py-3 pr-4">
                      {meta ? (
                        <Link
                          href={`/solution-blueprints/${meta.slug}`}
                          className="font-medium text-indigo-900 hover:underline"
                        >
                          {meta.title || meta.slug}
                        </Link>
                      ) : (
                        <span className="font-mono text-xs text-[rgb(var(--muted-foreground))]">
                          {l.blueprint_content_id.slice(0, 8)}…
                        </span>
                      )}
                      {l.promo_opt_in && (
                        <span className="ml-2 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                          promo ✓
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="text-[rgb(var(--foreground))]">
                        {PRICING_LABELS[l.pricing_mode] ?? l.pricing_mode}
                      </div>
                      <div className="text-xs text-[rgb(var(--muted-foreground))]">
                        {priceLabel}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[rgb(var(--muted-foreground))]">
                      {l.designer_pct}% / {l.ngo_pct}% / {l.platform_pct}%
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                          LISTING_STATUS_CLASSES[l.status] ?? 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-[rgb(var(--muted-foreground))]">
                      {fmtDate(l.created_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
