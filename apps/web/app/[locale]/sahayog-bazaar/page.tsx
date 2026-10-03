import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { buttonVariants, Chip, EmptyStateCoach } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { createPublicClient } from '@/lib/supabase/server';
import { ComingSoonTeaser } from './_components/ComingSoonTeaser';
import { ProductGrid, type CatalogueProduct } from './_components/ProductGrid';
import { DeliveryLocationCta } from './_components/DeliveryLocationCta';

// Sahayog Bazaar is the platform's "buy from people, not platforms" bet — every
// persona can browse. Declare the full persona set per hard rule 11.
export const personas = PERSONA_KEYS;

// Catalogue reads from the DB via the anon (public) client — ISR-friendly.
export const revalidate = 3600;

type ProductRow = {
  slug: string;
  title: string;
  price_paise: number;
  mrp_paise: number | null;
  unit: string;
  authentic_circular: boolean;
  product_kind_slug: string | null;
  merchants: { display_name: string } | { display_name: string }[] | null;
};

type KindRow = { slug: string; label: string };

function merchantName(m: ProductRow['merchants']): string | null {
  if (!m) return null;
  return Array.isArray(m) ? (m[0]?.display_name ?? null) : m.display_name;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const path = locale === 'en' ? '/sahayog-bazaar' : `/${locale}/sahayog-bazaar`;
  return {
    title: 'Sahayog Bazaar — eco-friendly goods from local makers',
    description:
      'Shop vetted, sustainable goods from SHGs, NGOs and disability-led makers — delivered to your doorstep. Khadi, organic, handmade, plastic-free and more.',
    alternates: {
      canonical: path,
      languages: { 'en-IN': '/sahayog-bazaar', 'x-default': '/sahayog-bazaar' },
    },
  };
}

export default async function SahayogBazaarPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ kind?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const filters = await searchParams;
  const supabase = createPublicClient();

  const { data: kindData } = await supabase
    .from('product_kinds')
    .select('slug, label')
    .eq('is_active', true)
    .order('sort_order');
  const kinds = (kindData ?? []) as KindRow[];
  const activeKind =
    filters.kind && kinds.some((k) => k.slug === filters.kind) ? filters.kind : undefined;

  let productQuery = supabase
    .from('sevashop_products')
    .select(
      'slug, title, price_paise, mrp_paise, unit, authentic_circular, product_kind_slug, merchants(display_name)',
    )
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(60);
  if (activeKind) productQuery = productQuery.eq('product_kind_slug', activeKind);
  const { data: rowData } = await productQuery;
  const rows = (rowData ?? []) as ProductRow[];

  const kindLabel = new Map(kinds.map((k) => [k.slug, k.label]));
  const products: CatalogueProduct[] = rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    price_paise: r.price_paise,
    mrp_paise: r.mrp_paise,
    unit: r.unit,
    authentic_circular: r.authentic_circular,
    merchant_name: merchantName(r.merchants),
    kind_label: r.product_kind_slug ? (kindLabel.get(r.product_kind_slug) ?? null) : null,
  }));

  // No live products and no active filter → show the coming-soon teaser.
  if (products.length === 0 && !activeKind) {
    return <ComingSoonTeaser locale={locale} activeKind={filters.kind} />;
  }

  const activeKindLabel = activeKind ? kindLabel.get(activeKind) : undefined;

  return (
    <main className="bg-surface pb-20">
      <header className="border-border bg-surface border-b">
        <div className="mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6 sm:pt-12 lg:px-8">
          <h1 className="text-ink font-display text-title sm:text-title-lg font-bold tracking-tight">
            Sahayog Bazaar
          </h1>
          <p className="text-ink-muted mt-2 max-w-2xl text-base">
            Everyday goods, made with purpose — from SHGs, NGOs and disability-led makers, delivered
            to your doorstep.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <DeliveryLocationCta />
            <Link
              href="/sahayog-bazaar/sell"
              className={buttonVariants({ variant: 'link', tone: 'primary', size: 'sm' })}
            >
              Sell on Sahayog Bazaar
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
          <Link
            href={{ pathname: '/sahayog-bazaar' }}
            aria-current={!activeKind ? 'true' : undefined}
          >
            <Chip tone={!activeKind ? 'role' : 'neutral'}>All goods</Chip>
          </Link>
          {kinds.map((k) => (
            <Link
              key={k.slug}
              href={{ pathname: '/sahayog-bazaar', query: { kind: k.slug } }}
              aria-current={activeKind === k.slug ? 'true' : undefined}
            >
              <Chip tone={activeKind === k.slug ? 'role' : 'neutral'}>{k.label}</Chip>
            </Link>
          ))}
        </nav>

        <div className="mt-6">
          {products.length === 0 ? (
            <EmptyStateCoach
              message={`No ${activeKindLabel ?? ''} goods on this shelf yet. New makers join every week — and the first shoppers shape what gets stocked here.`}
              ctaLabel="Browse all goods"
              ctaHref="/sahayog-bazaar"
              ctaVariant="outline"
            />
          ) : (
            <ProductGrid products={products} />
          )}
        </div>
      </div>
    </main>
  );
}
