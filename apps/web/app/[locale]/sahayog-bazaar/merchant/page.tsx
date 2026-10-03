import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { ProductCreateForm } from './_components/ProductCreateForm';
import { MerchantProductList, type MerchantProduct } from './_components/MerchantProductList';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Your Sahayog Bazaar merchant console',
  robots: { index: false, follow: false },
};

const NOTICE =
  'mx-auto max-w-xl rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-6 text-center shadow-sm';

export default async function MerchantConsolePage({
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
    .select('id, display_name, status')
    .eq('owner_profile_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1);
  const merchant = (merchantRows ?? [])[0] as
    | { id: string; display_name: string; status: string }
    | undefined;

  if (!merchant) {
    return (
      <main className="px-6 py-16">
        <div className={NOTICE}>
          <p className="text-sm text-[rgb(var(--muted-foreground))]">
            You don’t have a Sahayog Bazaar merchant account yet.
          </p>
          <Link
            href="/sahayog-bazaar/sell"
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Apply to sell
          </Link>
        </div>
      </main>
    );
  }

  if (merchant.status !== 'approved') {
    return (
      <main className="px-6 py-16">
        <div className={NOTICE}>
          <h1 className="text-lg font-semibold text-[rgb(var(--foreground))]">
            {merchant.display_name}
          </h1>
          <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
            Your merchant account is <strong>{merchant.status.replace('_', ' ')}</strong>. You’ll be
            able to list products once it’s approved.
          </p>
        </div>
      </main>
    );
  }

  const { data: kindData } = await supabase
    .from('product_kinds')
    .select('slug, label')
    .eq('is_active', true)
    .order('sort_order');
  const kinds = (kindData ?? []) as { slug: string; label: string }[];

  const { data: productData } = await supabase
    .from('sevashop_products')
    .select('id, slug, title, status, price_paise, unit')
    .eq('merchant_id', merchant.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(100);
  const products = (productData ?? []) as MerchantProduct[];

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        {merchant.display_name}
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Your Sahayog Bazaar merchant console — list products and submit them for review.
      </p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        <Link
          href="/sahayog-bazaar/merchant/orders"
          className="text-primary inline-flex items-center text-sm font-medium hover:underline"
        >
          Orders to fulfil →
        </Link>
        <Link
          href="/sahayog-bazaar/merchant/consignments"
          className="text-ink-muted inline-flex items-center text-sm font-medium hover:underline"
        >
          Deposit stock at a Kendra →
        </Link>
      </div>

      <section aria-labelledby="add-product" className="mt-8">
        <h2 id="add-product" className="text-lg font-semibold text-[rgb(var(--foreground))]">
          Add a product
        </h2>
        <p className="mb-4 mt-1 text-sm text-[rgb(var(--muted-foreground))]">
          New products start as a draft. Submit for review to go live on Sahayog Bazaar.
        </p>
        <ProductCreateForm kinds={kinds} />
      </section>

      <section aria-labelledby="your-products" className="mt-10">
        <h2 id="your-products" className="text-lg font-semibold text-[rgb(var(--foreground))]">
          Your products
        </h2>
        <div className="mt-4">
          <MerchantProductList products={products} />
        </div>
      </section>
    </main>
  );
}
