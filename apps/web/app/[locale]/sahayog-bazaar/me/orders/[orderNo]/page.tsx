import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Truck } from 'lucide-react';
import { PERSONA_KEYS, type OrderStatus } from '@sevapremi/validators';
import { Stepper, type StepperStep } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';
import {
  DELIVERY_TIMELINE,
  PICKUP_TIMELINE,
  ORDER_STATUS_LABEL,
  isTerminalNegative,
  statusChipClass,
} from '@/lib/sahayog-bazaar/order-status';
import { rupees } from '@/lib/sahayog-bazaar/format';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Order tracking — Sahayog Bazaar',
  robots: { index: false, follow: false },
};

type ItemRow = {
  title_snapshot: string;
  qty: number;
  unit_price_paise: number;
  line_total_paise: number;
};
type OrderRow = {
  id: string;
  order_no: string;
  status: OrderStatus;
  fulfillment_method: 'delivery' | 'pickup';
  subtotal_paise: number;
  delivery_fee_paise: number;
  tax_paise: number;
  total_paise: number;
  shipping_address: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  created_at: string;
  sevashop_order_items: ItemRow[] | null;
};

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ locale: string; orderNo: string }>;
}) {
  const { locale, orderNo } = await params;
  setRequestLocale(locale);

  if (!isSahayogBazaarCheckoutEnabled()) redirect(`/${locale}/sahayog-bazaar`);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/sahayog-bazaar/me/orders/${orderNo}`);

  const { data } = await supabase
    .from('sevashop_orders')
    .select(
      'id, order_no, status, fulfillment_method, subtotal_paise, delivery_fee_paise, tax_paise, total_paise, shipping_address, contact_name, contact_phone, created_at, sevashop_order_items(title_snapshot, qty, unit_price_paise, line_total_paise)',
    )
    .eq('order_no', orderNo)
    .eq('buyer_id', user.id) // /me/ route: only ever the viewer's own order
    .maybeSingle();
  const order = data as OrderRow | null;
  if (!order) notFound();

  const items = order.sevashop_order_items ?? [];
  const timeline = order.fulfillment_method === 'pickup' ? PICKUP_TIMELINE : DELIVERY_TIMELINE;
  const currentIdx = timeline.indexOf(order.status);

  const steps: StepperStep[] = timeline.map((step, idx) => ({
    label: ORDER_STATUS_LABEL[step],
    state:
      currentIdx === -1
        ? 'todo'
        : idx < currentIdx
          ? 'done'
          : idx === currentIdx
            ? 'current'
            : 'todo',
  }));

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-ink-muted text-sm">
        <Link href="/sahayog-bazaar/me/orders" className="hover:text-primary hover:underline">
          Your orders
        </Link>{' '}
        / <span className="text-ink">{order.order_no}</span>
      </nav>

      <div className="mt-4 flex items-center justify-between gap-3">
        <h1 className="text-ink font-display text-title font-bold tracking-tight">
          {order.order_no}
        </h1>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusChipClass(order.status)}`}
        >
          {ORDER_STATUS_LABEL[order.status]}
        </span>
      </div>

      {/* Timeline */}
      {isTerminalNegative(order.status) ? (
        <p className="border-danger/20 bg-danger/10 text-danger mt-6 rounded-xl border p-4 text-sm">
          This order is {ORDER_STATUS_LABEL[order.status].toLowerCase()}.
          {order.status === 'cancelled' || order.status === 'refunded'
            ? ' Any payment is being refunded — it takes 3–5 days.'
            : ''}
        </p>
      ) : (
        <div className="mt-6">
          <Stepper steps={steps} />
        </div>
      )}

      {/* Items */}
      <h2 className="text-ink mt-8 text-sm font-semibold">Items</h2>
      <ul className="divide-border border-border mt-2 divide-y rounded-2xl border">
        {items.map((i, idx) => (
          <li key={idx} className="flex items-center justify-between p-3 text-sm">
            <span className="text-ink">
              {i.title_snapshot} <span className="text-ink-muted">×{i.qty}</span>
            </span>
            <span className="text-ink font-medium">{rupees(i.line_total_paise)}</span>
          </li>
        ))}
      </ul>

      {/* Totals */}
      <div className="border-border mt-4 rounded-2xl border p-4 text-sm">
        <Row label="Subtotal" value={rupees(order.subtotal_paise)} />
        <Row
          label="Delivery"
          value={order.delivery_fee_paise === 0 ? 'Free' : rupees(order.delivery_fee_paise)}
        />
        {order.tax_paise > 0 ? <Row label="Tax" value={rupees(order.tax_paise)} /> : null}
        <div className="border-border text-ink mt-2 flex justify-between border-t pt-2 text-base font-semibold">
          <span>Total</span>
          <span>{rupees(order.total_paise)}</span>
        </div>
      </div>

      {order.fulfillment_method === 'delivery' && order.shipping_address ? (
        <div className="border-border mt-4 rounded-2xl border p-4 text-sm">
          <h2 className="text-ink flex items-center gap-2 font-semibold">
            <Truck size={16} aria-hidden="true" /> Delivering to
          </h2>
          <p className="text-ink-muted mt-1">{order.contact_name}</p>
          <p className="text-ink-muted">{order.contact_phone}</p>
          <p className="text-ink-muted whitespace-pre-line">{order.shipping_address}</p>
        </div>
      ) : null}
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-ink-muted flex justify-between py-1">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
