import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS, type OrderStatus } from '@sevapremi/validators';
import { buttonVariants, EmptyStateCoach, SectionHeader } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';
import { ORDER_STATUS_LABEL, statusChipClass } from '@/lib/sahayog-bazaar/order-status';
import { rupees } from '@/lib/sahayog-bazaar/format';
import { DeliveryLocationCta } from '../_components/DeliveryLocationCta';

// The personalized "My Sahayog Bazaar" zone. Dynamic + noindex — it carries per-user
// data and must never live on the ISR catalogue (rendering-split rule). Renders
// in both checkout-flag states; the orders block coaches when ordering is gated.
export const personas = PERSONA_KEYS;
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Sahayog Bazaar',
  robots: { index: false, follow: false },
};

type OrderRow = {
  id: string;
  order_no: string;
  status: OrderStatus;
  total_paise: number;
  created_at: string;
  sevashop_order_items: { title_snapshot: string; qty: number }[] | null;
};

export default async function MySahayogBazaarPage({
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

  if (!user) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="text-ink font-display text-title font-bold tracking-tight">
          My Sahayog Bazaar
        </h1>
        <div className="mt-6">
          <EmptyStateCoach
            message="Sign in to see your saved goods and track your orders. It's how Sahayog Bazaar remembers the makers you love."
            ctaLabel="Sign in"
            ctaHref={`/${locale}/login?next=/${locale}/sahayog-bazaar/me`}
          />
        </div>
      </main>
    );
  }

  const checkoutOpen = isSahayogBazaarCheckoutEnabled();
  let orders: OrderRow[] = [];
  if (checkoutOpen) {
    const { data } = await supabase
      .from('sevashop_orders')
      .select(
        'id, order_no, status, total_paise, created_at, sevashop_order_items(title_snapshot, qty)',
      )
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false })
      .limit(3);
    orders = (data ?? []) as OrderRow[];
  }

  return (
    <main className="mx-auto max-w-2xl space-y-10 px-4 py-8 sm:px-6">
      <h1 className="text-ink font-display text-title font-bold tracking-tight">
        My Sahayog Bazaar
      </h1>

      <section>
        <SectionHeader title="Deliver to" />
        <DeliveryLocationCta />
      </section>

      <section>
        <SectionHeader
          title="Your orders"
          action={
            orders.length > 0 ? (
              <Link
                href="/sahayog-bazaar/me/orders"
                className={buttonVariants({ variant: 'link', tone: 'primary', size: 'sm' })}
              >
                See all
              </Link>
            ) : undefined
          }
        />
        {orders.length === 0 ? (
          <EmptyStateCoach
            message={
              checkoutOpen
                ? "No orders yet. When you buy here, you'll track every parcel from the maker's bench to your doorstep."
                : 'Ordering opens soon. Your orders and their journey will live here.'
            }
            ctaLabel="Browse Sahayog Bazaar"
            ctaHref="/sahayog-bazaar"
            ctaVariant="outline"
          />
        ) : (
          <ul className="space-y-3">
            {orders.map((o) => {
              const items = o.sevashop_order_items ?? [];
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
                  <p className="text-ink mt-2 text-sm font-semibold">{rupees(o.total_paise)}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <SectionHeader title="Saved goods" />
        <EmptyStateCoach
          message="Nothing saved yet. Tap the heart on any good to keep it here — handy for when payday lands or a festival's near."
          ctaLabel="Browse Sahayog Bazaar"
          ctaHref="/sahayog-bazaar"
          ctaVariant="outline"
        />
      </section>
    </main>
  );
}
