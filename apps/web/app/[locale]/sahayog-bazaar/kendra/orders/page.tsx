import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS, type OrderStatus } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';
import { ORDER_STATUS_LABEL, statusChipClass } from '@/lib/sahayog-bazaar/order-status';
import { rupees } from '../../_components/ProductGrid';
import { PackButton } from './_components/PackButton';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Kendra orders — Sahayog Bazaar',
  robots: { index: false, follow: false },
};

type ItemRow = { title_snapshot: string; qty: number };
type OrderRow = {
  id: string;
  order_no: string;
  status: OrderStatus;
  fulfillment_method: string;
  total_paise: number;
  created_at: string;
  sevashop_order_items: ItemRow[] | null;
};

export default async function KendraOrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  if (!isSahayogBazaarCheckoutEnabled()) redirect(`/${locale}/sahayog-bazaar`);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  const { data: kendraData } = await supabase
    .from('kendras')
    .select('id, name')
    .eq('steward_profile_id', user.id)
    .is('deleted_at', null);
  const kendras = (kendraData ?? []) as { id: string; name: string }[];

  if (kendras.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <h1 className="text-xl font-semibold text-[rgb(var(--foreground))]">
          No Kendra to operate
        </h1>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
          You aren’t set as the operator of a SevaKendra yet.
        </p>
      </main>
    );
  }

  const kendraIds = kendras.map((k) => k.id);
  const { data } = await supabase
    .from('sevashop_orders')
    .select(
      'id, order_no, status, fulfillment_method, total_paise, created_at, sevashop_order_items(title_snapshot, qty)',
    )
    .in('kendra_id', kendraIds)
    .in('status', ['confirmed', 'packed'])
    .order('created_at', { ascending: true })
    .limit(100);
  const orders = (data ?? []) as OrderRow[];
  const toPack = orders.filter((o) => o.status === 'confirmed');
  const packed = orders.filter((o) => o.status === 'packed');

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
          Orders to fulfil
        </h1>
        <Link
          href="/sahayog-bazaar/kendra"
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          Kendra console
        </Link>
      </div>

      <h2 className="mt-6 text-sm font-semibold text-[rgb(var(--foreground))]">
        Confirmed — ready to pack
      </h2>
      {toPack.length === 0 ? (
        <p className="mt-2 rounded-xl border border-[rgb(var(--border))] p-4 text-sm text-[rgb(var(--muted-foreground))]">
          No confirmed orders waiting.
        </p>
      ) : (
        <ul className="mt-2 space-y-3">
          {toPack.map((o) => (
            <li
              key={o.id}
              className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[rgb(var(--foreground))]">
                  {o.order_no}
                </span>
                <span className="text-xs capitalize text-[rgb(var(--muted-foreground))]">
                  {o.fulfillment_method}
                </span>
              </div>
              <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
                {(o.sevashop_order_items ?? [])
                  .map((i) => `${i.title_snapshot} ×${i.qty}`)
                  .join(', ')}
              </p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-emerald-800">
                  {rupees(o.total_paise)}
                </span>
                <PackButton orderId={o.id} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {packed.length > 0 ? (
        <>
          <h2 className="mt-8 text-sm font-semibold text-[rgb(var(--foreground))]">Packed</h2>
          <ul className="mt-2 divide-y divide-[rgb(var(--border))] rounded-2xl border border-[rgb(var(--border))]">
            {packed.map((o) => (
              <li key={o.id} className="flex items-center justify-between p-3 text-sm">
                <span className="font-medium text-[rgb(var(--foreground))]">{o.order_no}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusChipClass(o.status)}`}
                >
                  {ORDER_STATUS_LABEL[o.status]}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </main>
  );
}
