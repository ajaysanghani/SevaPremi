import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS, type OrderStatus } from '@sevapremi/validators';
import { EmptyStateCoach } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';
import { ORDER_STATUS_LABEL, statusChipClass } from '@/lib/sahayog-bazaar/order-status';
import { rupees } from '@/lib/sahayog-bazaar/format';
import { CancelButton } from './_components/CancelButton';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Your orders — Sahayog Bazaar',
  robots: { index: false, follow: false },
};

type ItemRow = { title_snapshot: string; qty: number };
type OrderRow = {
  id: string;
  order_no: string;
  status: OrderStatus;
  total_paise: number;
  fulfillment_method: string;
  created_at: string;
  sevashop_order_items: ItemRow[] | null;
};

export default async function MyOrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  if (!isSahayogBazaarCheckoutEnabled()) redirect(`/${locale}/sahayog-bazaar`);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/sahayog-bazaar/me/orders`);

  const { data } = await supabase
    .from('sevashop_orders')
    .select(
      'id, order_no, status, total_paise, fulfillment_method, created_at, sevashop_order_items(title_snapshot, qty)',
    )
    .eq('buyer_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);
  const orders = (data ?? []) as OrderRow[];

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="text-ink font-display text-title font-bold tracking-tight">Your orders</h1>

      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyStateCoach
            message="No orders yet. When you buy here, every rupee reaches a maker — not a middleman. Your orders and their journey will live here."
            ctaLabel="Browse Sahayog Bazaar"
            ctaHref="/sahayog-bazaar"
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => {
            const items = o.sevashop_order_items ?? [];
            const canCancel = o.status === 'created' || o.status === 'payment_pending';
            return (
              <li
                key={o.id}
                className="border-border bg-surface-raised rounded-2xl border p-4 shadow-sm ring-1 ring-black/5"
              >
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={`/sahayog-bazaar/me/orders/${o.order_no}`}
                    className="text-ink hover:text-primary text-sm font-semibold hover:underline"
                  >
                    {o.order_no}
                  </Link>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusChipClass(o.status)}`}
                  >
                    {ORDER_STATUS_LABEL[o.status]}
                  </span>
                </div>
                <p className="text-ink-muted mt-1 text-xs">
                  {items.map((i) => `${i.title_snapshot} ×${i.qty}`).join(', ') || '—'}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-ink text-sm font-semibold">{rupees(o.total_paise)}</span>
                  {canCancel ? <CancelButton orderId={o.id} /> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
