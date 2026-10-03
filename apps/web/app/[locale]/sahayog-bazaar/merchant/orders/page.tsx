import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { MapPin, Phone } from 'lucide-react';
import { PERSONA_KEYS, type OrderStatus } from '@sevapremi/validators';
import { EmptyStateCoach } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { ORDER_STATUS_LABEL, statusChipClass } from '@/lib/sahayog-bazaar/order-status';
import { OrderFulfilControls } from './_components/OrderFulfilControls';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Orders to fulfil — Sahayog Bazaar merchant',
  robots: { index: false, follow: false },
};

type ItemRow = { title: string; qty: number };
type OrderRow = {
  id: string;
  order_no: string;
  status: OrderStatus;
  contact_name: string | null;
  contact_phone: string | null;
  shipping_address: string | null;
  tracking_ref: string | null;
  created_at: string;
  items: ItemRow[] | null;
};

export default async function MerchantOrdersPage({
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
  if (!user) redirect(`/${locale}/login?next=/${locale}/sahayog-bazaar/merchant/orders`);

  const { data: merchantRows } = await supabase
    .from('merchants')
    .select('id')
    .eq('owner_profile_id', user.id)
    .limit(1);
  if (!(merchantRows ?? []).length) redirect(`/${locale}/sahayog-bazaar/merchant`);

  // Fulfilment projection (ship-to PII + the merchant's own items, NO financials)
  // via the SECURITY DEFINER sevashop_merchant_orders() — see migration
  // 20260617000003. Merchants have no base-table read on sevashop_orders.
  const { data: orderData } = await supabase.rpc('sevashop_merchant_orders');
  const orders = (orderData ?? []) as OrderRow[];

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-ink-muted text-sm">
        <Link href="/sahayog-bazaar/merchant" className="hover:text-primary hover:underline">
          Merchant console
        </Link>{' '}
        / <span className="text-ink">Orders</span>
      </nav>
      <h1 className="text-ink font-display text-title mt-2 font-bold tracking-tight">
        Orders to fulfil
      </h1>
      <p className="text-ink-muted mt-1 text-sm">
        Dispatch confirmed orders and mark them delivered. SevaPremi settles your earnings after the
        return window.
      </p>

      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyStateCoach
            message="No orders yet. When a buyer orders one of your goods, it'll appear here to dispatch — with their delivery address."
            ctaLabel="Manage your products"
            ctaHref={`/${locale}/sahayog-bazaar/merchant`}
            ctaVariant="outline"
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => {
            const items = o.items ?? [];
            return (
              <li
                key={o.id}
                className="border-border bg-surface-raised rounded-2xl border p-4 shadow-sm ring-1 ring-black/5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink text-sm font-semibold">{o.order_no}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusChipClass(o.status)}`}
                  >
                    {ORDER_STATUS_LABEL[o.status]}
                  </span>
                </div>
                <p className="text-ink-muted mt-1 text-xs">
                  {items.map((i) => `${i.title} ×${i.qty}`).join(', ')}
                </p>

                {o.shipping_address ? (
                  <div className="text-ink-muted mt-2 space-y-0.5 text-xs">
                    <p className="text-ink flex items-center gap-1.5">
                      <MapPin size={12} aria-hidden="true" />
                      {o.contact_name}
                    </p>
                    {o.contact_phone ? (
                      <p className="flex items-center gap-1.5">
                        <Phone size={12} aria-hidden="true" />
                        {o.contact_phone}
                      </p>
                    ) : null}
                    <p className="whitespace-pre-line">{o.shipping_address}</p>
                  </div>
                ) : null}

                <OrderFulfilControls
                  orderId={o.id}
                  status={o.status}
                  trackingRef={o.tracking_ref}
                />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
