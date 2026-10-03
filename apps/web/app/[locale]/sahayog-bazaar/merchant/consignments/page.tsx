import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { ConsignmentCreateForm } from './_components/ConsignmentCreateForm';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Deposit stock — Sahayog Bazaar merchant',
  robots: { index: false, follow: false },
};

const STATUS_CLASSES: Record<string, string> = {
  planned: 'bg-blue-100 text-blue-900',
  in_transit: 'bg-amber-100 text-amber-900',
  received: 'bg-emerald-100 text-emerald-900',
  partial: 'bg-amber-100 text-amber-900',
  discrepancy: 'bg-rose-100 text-rose-900',
  closed: 'bg-gray-100 text-gray-700',
};

type ConsignmentRow = {
  id: string;
  status: string;
  created_at: string;
  kendras: { name: string } | { name: string }[] | null;
};

function kendraName(k: ConsignmentRow['kendras']): string {
  if (!k) return '—';
  return (Array.isArray(k) ? k[0]?.name : k.name) ?? '—';
}

function fmtDate(value: string): string {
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

export default async function MerchantConsignmentsPage({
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

  const { data: merchantRows } = await supabase
    .from('merchants')
    .select('id, status')
    .eq('owner_profile_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1);
  const merchant = (merchantRows ?? [])[0] as { id: string; status: string } | undefined;
  if (!merchant || merchant.status !== 'approved') {
    redirect(`/${locale}/sahayog-bazaar/merchant`);
  }

  const [{ data: kendraData }, { data: productData }, { data: consignmentData }] =
    await Promise.all([
      supabase.from('kendras').select('id, name').eq('status', 'active').order('name'),
      supabase
        .from('sevashop_products')
        .select('id, title')
        .eq('merchant_id', merchant.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('merchant_consignments')
        .select('id, status, created_at, kendras(name)')
        .eq('merchant_id', merchant.id)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

  const kendras = ((kendraData ?? []) as { id: string; name: string }[]).map((k) => ({
    id: k.id,
    label: k.name,
  }));
  const products = ((productData ?? []) as { id: string; title: string }[]).map((p) => ({
    id: p.id,
    label: p.title,
  }));
  const consignments = (consignmentData ?? []) as ConsignmentRow[];

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <nav aria-label="Merchant" className="text-sm">
        <Link
          href="/sahayog-bazaar/merchant"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          ← Merchant console
        </Link>
      </nav>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Deposit stock at a Kendra
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Create a deposit, then drop your goods at the Kendra — the operator confirms what arrives.
      </p>

      <section aria-labelledby="new-deposit" className="mt-8">
        <h2 id="new-deposit" className="text-lg font-semibold text-[rgb(var(--foreground))]">
          New deposit
        </h2>
        {kendras.length === 0 ? (
          <p className="mt-3 rounded-xl border border-[rgb(var(--border))] p-6 text-center text-sm text-[rgb(var(--muted-foreground))]">
            No active Kendras yet — check back soon.
          </p>
        ) : (
          <div className="mt-4">
            <ConsignmentCreateForm kendras={kendras} products={products} />
          </div>
        )}
      </section>

      <section aria-labelledby="your-deposits" className="mt-10">
        <h2 id="your-deposits" className="text-lg font-semibold text-[rgb(var(--foreground))]">
          Your deposits
        </h2>
        {consignments.length === 0 ? (
          <p className="mt-4 rounded-xl border border-[rgb(var(--border))] p-6 text-center text-sm text-[rgb(var(--muted-foreground))]">
            No deposits yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[rgb(var(--border))]">
            {consignments.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <span className="font-medium text-[rgb(var(--foreground))]">
                    {kendraName(c.kendras)}
                  </span>
                  <span className="ml-2 text-xs text-[rgb(var(--muted-foreground))]">
                    {fmtDate(c.created_at)}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    STATUS_CLASSES[c.status] ?? 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {c.status.replace('_', ' ')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
