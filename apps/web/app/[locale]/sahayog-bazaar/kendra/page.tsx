import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';
import { GoodsReceiptForm, type ReceiptLine } from './_components/GoodsReceiptForm';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Kendra console — Sahayog Bazaar',
  robots: { index: false, follow: false },
};

function one<T extends object>(v: T | T[] | null | undefined): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

type LineRow = {
  id: string;
  qty_planned: number;
  sevashop_products: { title: string } | { title: string }[] | null;
};
type ConsignmentRow = {
  id: string;
  status: string;
  kendra_id: string;
  created_at: string;
  merchants: { display_name: string } | { display_name: string }[] | null;
  consignment_lines: LineRow[] | null;
};
type InventoryRow = {
  kendra_id: string;
  qty_on_hand: number;
  sevashop_products: { title: string } | { title: string }[] | null;
};

export default async function KendraConsolePage({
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

  const { data: kendraData } = await supabase
    .from('kendras')
    .select('id, name, status')
    .eq('steward_profile_id', user.id)
    .is('deleted_at', null)
    .order('name');
  const kendras = (kendraData ?? []) as { id: string; name: string; status: string }[];

  if (kendras.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <h1 className="text-xl font-semibold text-[rgb(var(--foreground))]">
          No Kendra to operate
        </h1>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
          You aren’t set as the operator of a SevaKendra yet. The Sahayog Bazaar team assigns Kendra
          operators.
        </p>
      </main>
    );
  }

  const kendraIds = kendras.map((k) => k.id);

  const [{ data: consignmentData }, { data: inventoryData }] = await Promise.all([
    supabase
      .from('merchant_consignments')
      .select(
        'id, status, kendra_id, created_at, merchants(display_name), consignment_lines(id, qty_planned, sevashop_products(title))',
      )
      .in('kendra_id', kendraIds)
      .in('status', ['planned', 'in_transit'])
      .order('created_at', { ascending: true }),
    supabase
      .from('kendra_inventory')
      .select('kendra_id, qty_on_hand, sevashop_products(title)')
      .in('kendra_id', kendraIds)
      .gt('qty_on_hand', 0)
      .order('qty_on_hand', { ascending: false })
      .limit(200),
  ]);

  const consignments = (consignmentData ?? []) as ConsignmentRow[];
  const inventory = (inventoryData ?? []) as InventoryRow[];

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Kendra console
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Receive merchant deposits and keep an eye on stock.
      </p>
      {isSahayogBazaarCheckoutEnabled() ? (
        <Link
          href="/sahayog-bazaar/kendra/orders"
          className="mt-3 inline-flex min-h-[40px] items-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Orders to fulfil →
        </Link>
      ) : null}

      {kendras.map((kendra) => {
        const incoming = consignments.filter((c) => c.kendra_id === kendra.id);
        const stock = inventory.filter((i) => i.kendra_id === kendra.id);
        return (
          <section key={kendra.id} className="mt-8">
            <h2 className="text-lg font-semibold text-[rgb(var(--foreground))]">
              {kendra.name}{' '}
              <span className="text-xs font-normal text-[rgb(var(--muted-foreground))]">
                ({kendra.status})
              </span>
            </h2>

            <h3 className="mt-4 text-sm font-semibold text-[rgb(var(--foreground))]">
              Incoming deposits
            </h3>
            {incoming.length === 0 ? (
              <p className="mt-2 rounded-xl border border-[rgb(var(--border))] p-4 text-sm text-[rgb(var(--muted-foreground))]">
                No deposits waiting to be received.
              </p>
            ) : (
              <ul className="mt-2 space-y-4">
                {incoming.map((c) => {
                  const merchant = one(c.merchants);
                  const lines: ReceiptLine[] = (c.consignment_lines ?? []).map((l) => ({
                    lineId: l.id,
                    title: one(l.sevashop_products)?.title ?? 'Product',
                    qtyPlanned: l.qty_planned,
                  }));
                  return (
                    <li
                      key={c.id}
                      className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4 shadow-sm"
                    >
                      <div className="text-sm font-medium text-[rgb(var(--foreground))]">
                        {merchant?.display_name ?? 'Merchant'}{' '}
                        <span className="text-xs font-normal text-[rgb(var(--muted-foreground))]">
                          · {c.status}
                        </span>
                      </div>
                      {lines.length > 0 ? (
                        <GoodsReceiptForm consignmentId={c.id} lines={lines} />
                      ) : (
                        <p className="mt-2 text-xs text-[rgb(var(--muted-foreground))]">
                          This deposit has no line items.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <h3 className="mt-6 text-sm font-semibold text-[rgb(var(--foreground))]">In stock</h3>
            {stock.length === 0 ? (
              <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
                No stock on hand yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-[rgb(var(--border))]">
                {stock.map((i, idx) => (
                  <li key={idx} className="flex items-center justify-between py-2 text-sm">
                    <span className="text-[rgb(var(--foreground))]">
                      {one(i.sevashop_products)?.title ?? 'Product'}
                    </span>
                    <span className="font-medium text-emerald-800">{i.qty_on_hand}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </main>
  );
}
