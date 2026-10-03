import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ShieldCheck, Truck } from 'lucide-react';
import { Chip } from '@sevapremi/ui';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createPublicClient } from '@/lib/supabase/server';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';
import { rupees } from '@/lib/sahayog-bazaar/format';
import { AddToCartButton } from '../_components/AddToCartButton';

export const personas = PERSONA_KEYS;
export const revalidate = 3600;

type DetailRow = {
  id: string;
  slug: string;
  title: string;
  description_md: string | null;
  price_paise: number;
  mrp_paise: number | null;
  unit: string;
  authentic_circular: boolean;
  merchants: { display_name: string } | { display_name: string }[] | null;
  product_kinds: { label: string } | { label: string }[] | null;
};

function one<T extends object>(v: T | T[] | null): T | null {
  if (!v) return null;
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

const SELECT =
  'id, slug, title, description_md, price_paise, mrp_paise, unit, authentic_circular, merchants(display_name), product_kinds(label)';

export async function generateStaticParams() {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('sevashop_products')
    .select('slug')
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(24);
  return (data ?? []).map((row) => ({ slug: (row as { slug: string }).slug }));
}

async function getProduct(slug: string): Promise<DetailRow | null> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('sevashop_products')
    .select(SELECT)
    .eq('slug', slug)
    .eq('status', 'active')
    .is('deleted_at', null)
    .maybeSingle();
  return (data as DetailRow | null) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: 'Product not found · Sahayog Bazaar' };
  const description = (product.description_md ?? '').replace(/\s+/g, ' ').slice(0, 160);
  const canonical = `/${locale}/sahayog-bazaar/${slug}`;
  return {
    title: `${product.title} · Sahayog Bazaar`,
    description:
      description || `${product.title} on Sahayog Bazaar — eco-friendly goods from local makers.`,
    alternates: { canonical, languages: { 'en-IN': `/en/sahayog-bazaar/${slug}` } },
    openGraph: { title: product.title, description, type: 'website', url: canonical },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const product = await getProduct(slug);
  if (!product) notFound();

  const merchant = one(product.merchants);
  const kind = one(product.product_kinds);
  const checkoutOpen = isSahayogBazaarCheckoutEnabled();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.title,
        description:
          (product.description_md ?? '').replace(/\s+/g, ' ').slice(0, 500) || product.title,
        category: kind?.label,
        ...(merchant ? { brand: { '@type': 'Brand', name: merchant.display_name } } : {}),
        offers: {
          '@type': 'Offer',
          price: (product.price_paise / 100).toFixed(2),
          priceCurrency: 'INR',
          // Don't assert in-stock while ordering is gated (drop-ship, no live inventory).
          availability: checkoutOpen ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
          ...(merchant ? { seller: { '@type': 'Organization', name: merchant.display_name } } : {}),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Sahayog Bazaar', item: '/sahayog-bazaar' },
          {
            '@type': 'ListItem',
            position: 2,
            name: product.title,
            item: `/sahayog-bazaar/${slug}`,
          },
        ],
      },
    ],
  };

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-ink-muted text-sm">
        <Link href="/sahayog-bazaar" className="hover:text-primary hover:underline">
          Sahayog Bazaar
        </Link>{' '}
        / <span className="text-ink">{product.title}</span>
      </nav>

      {kind?.label || product.authentic_circular ? (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {kind?.label ? <Chip tone="label">{kind.label}</Chip> : null}
          {product.authentic_circular ? (
            <Chip tone="cta">
              <ShieldCheck size={12} aria-hidden="true" /> Authentic circular
            </Chip>
          ) : null}
        </div>
      ) : null}

      <h1 className="text-ink font-display text-title sm:text-title-lg mt-2 font-bold tracking-tight">
        {product.title}
      </h1>
      {merchant ? <p className="text-ink-muted mt-1 text-sm">by {merchant.display_name}</p> : null}

      <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <span className="text-ink text-2xl font-semibold">{rupees(product.price_paise)}</span>
        <span className="text-ink-muted text-base">/ {product.unit}</span>
        {product.mrp_paise && product.mrp_paise > product.price_paise ? (
          <>
            <span className="text-ink-muted text-sm line-through">{rupees(product.mrp_paise)}</span>
            <span className="text-success text-sm font-medium">
              You save {rupees(product.mrp_paise - product.price_paise)}
            </span>
          </>
        ) : null}
      </p>

      {product.description_md ? (
        <div className="text-ink mt-6 whitespace-pre-line text-base leading-relaxed">
          {product.description_md}
        </div>
      ) : null}

      {checkoutOpen ? (
        <AddToCartButton
          product={{
            productId: product.id,
            slug: product.slug,
            title: product.title,
            pricePaise: product.price_paise,
            unit: product.unit,
          }}
        />
      ) : (
        <div className="border-border bg-surface-sunken mt-8 rounded-2xl border p-5">
          <p className="text-ink text-sm font-semibold">Ordering opens soon</p>
          <p className="text-ink-muted mt-1 text-sm">
            We&apos;re onboarding makers now. Browse the catalogue meanwhile —{' '}
            <Link href="/sahayog-bazaar" className="text-primary font-medium hover:underline">
              explore more of Sahayog Bazaar
            </Link>
            .
          </p>
        </div>
      )}

      <p className="text-ink-muted mt-6 flex items-center gap-2 text-sm">
        <Truck size={16} aria-hidden="true" />
        Delivered to your doorstep across India.
      </p>
    </main>
  );
}
