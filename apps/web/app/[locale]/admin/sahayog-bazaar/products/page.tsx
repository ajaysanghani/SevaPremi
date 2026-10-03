import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { canAccessAdminUnit } from '@/lib/auth/roles';
import { ProductModerateActions } from './_components/ProductModerateActions';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Sahayog Bazaar products',
  robots: { index: false, follow: false },
};

const STATUSES = ['pending_review', 'active', 'draft', 'rejected', 'archived'] as const;

const STATUS_CLASSES: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  pending_review: 'bg-amber-100 text-amber-900',
  active: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-rose-100 text-rose-900',
  archived: 'bg-gray-100 text-gray-700',
};

type ProductRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  price_paise: number;
  unit: string;
  authentic_circular: boolean;
  merchants: { display_name: string } | { display_name: string }[] | null;
};

function merchantName(m: ProductRow['merchants']): string {
  if (!m) return '—';
  return (Array.isArray(m) ? m[0]?.display_name : m.display_name) ?? '—';
}

function rupees(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
}

export default async function AdminSahayogBazaarProductsPage({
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

  const valid =
    statusFilter &&
    ((STATUSES as readonly string[]).includes(statusFilter) || statusFilter === 'all');
  const effective = valid ? statusFilter! : 'pending_review';

  let query = supabase
    .from('sevashop_products')
    .select(
      'id, slug, title, status, price_paise, unit, authentic_circular, merchants(display_name)',
    )
    .order('created_at', { ascending: false })
    .limit(100);
  if (effective !== 'all') query = query.eq('status', effective);
  const { data } = await query;
  const products = (data ?? []) as ProductRow[];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav aria-label="Sahayog Bazaar admin" className="flex gap-4 text-sm">
        <Link
          href="/admin/sahayog-bazaar"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          Merchants
        </Link>
        <span className="font-semibold text-[rgb(var(--foreground))]">Products</span>
      </nav>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Sahayog Bazaar — products
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Review submitted products, publish them, and grant the authentic-circular badge.
      </p>

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        {(
          ['pending_review', 'all', ...STATUSES.filter((s) => s !== 'pending_review')] as const
        ).map((s) => (
          <Link
            key={s}
            href={{ pathname: '/admin/sahayog-bazaar/products', query: { status: s } }}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              effective === s
                ? 'bg-emerald-700 text-white'
                : 'bg-[rgb(var(--muted))] text-[rgb(var(--foreground))]'
            }`}
          >
            {s.replace('_', ' ')}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-[rgb(var(--border))] p-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
          No products with status “{effective}”.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] text-left text-xs uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
                <th className="py-2 pr-4">Product</th>
                <th className="py-2 pr-4">Merchant</th>
                <th className="py-2 pr-4">Price</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-[rgb(var(--border))] align-top">
                  <td className="py-3 pr-4">
                    <div className="font-medium text-[rgb(var(--foreground))]">{p.title}</div>
                    {p.authentic_circular ? (
                      <div className="text-[10px] font-semibold text-emerald-700">
                        authentic circular
                      </div>
                    ) : null}
                  </td>
                  <td className="py-3 pr-4 text-xs text-[rgb(var(--muted-foreground))]">
                    {merchantName(p.merchants)}
                  </td>
                  <td className="py-3 pr-4 text-xs text-[rgb(var(--muted-foreground))]">
                    {rupees(p.price_paise)} / {p.unit}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_CLASSES[p.status] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {p.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3">
                    <ProductModerateActions
                      productId={p.id}
                      status={p.status}
                      authenticCircular={p.authentic_circular}
                    />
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
