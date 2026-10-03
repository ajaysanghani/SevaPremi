import Image from 'next/image';
import { MapPin, ShieldCheck } from 'lucide-react';
import { Card, CardMedia, Chip } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { rupees } from '@/lib/sahayog-bazaar/format';

// The canonical Sahayog Bazaar product card (design-language §6.1 contract):
// real media or none (never placeholder art), ≥2 real facts (title + price/unit
// always present), ≤2 chips (category + trust), ≤1 action (the whole card links
// to detail). Composes Card + CardMedia + Chip — no bespoke shell.
export type CatalogueProduct = {
  slug: string;
  title: string;
  price_paise: number;
  mrp_paise: number | null;
  unit: string;
  authentic_circular: boolean;
  merchant_name: string | null;
  kind_label: string | null;
  // NEEDS-JOIN (P3.9): merchants.locality_id → localities.name. Optional; omitted today.
  locality_name?: string | null;
  // NEEDS-JOIN (P3.9): media where entity_type='product'. Optional; card is text-first when absent.
  image_url?: string | null;
};

export function ProductCard({ product: p }: { product: CatalogueProduct }) {
  const hasDiscount = p.mrp_paise != null && p.mrp_paise > p.price_paise;
  const savePaise = hasDiscount ? (p.mrp_paise as number) - p.price_paise : 0;

  return (
    <Link
      href={`/sahayog-bazaar/${p.slug}`}
      className="focus-visible:outline-ring group block h-full rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <Card className="flex-col overflow-hidden">
        {p.image_url ? (
          <CardMedia>
            <Image
              src={p.image_url}
              alt={p.title}
              width={400}
              height={250}
              className="h-full w-full object-cover"
            />
          </CardMedia>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col p-4">
          {p.kind_label || p.authentic_circular ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {p.kind_label ? <Chip tone="label">{p.kind_label}</Chip> : null}
              {p.authentic_circular ? (
                <Chip tone="cta">
                  <ShieldCheck size={12} aria-hidden="true" /> Authentic circular
                </Chip>
              ) : null}
            </div>
          ) : null}

          <h3 className="text-ink group-hover:text-primary text-subhead mt-2 line-clamp-2 font-semibold">
            {p.title}
          </h3>

          {p.merchant_name || p.locality_name ? (
            <div className="text-ink-muted mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
              {p.merchant_name ? <span>by {p.merchant_name}</span> : null}
              {p.locality_name ? (
                <span className="flex items-center gap-1">
                  <MapPin size={12} aria-hidden="true" />
                  {p.locality_name}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-ink text-base font-semibold">{rupees(p.price_paise)}</span>
            <span className="text-ink-muted text-sm">/ {p.unit}</span>
            {hasDiscount ? (
              <span className="text-ink-muted text-xs line-through">
                {rupees(p.mrp_paise as number)}
              </span>
            ) : null}
          </div>
          {hasDiscount ? (
            <span className="text-success mt-1 text-xs font-medium">
              You save {rupees(savePaise)}
            </span>
          ) : null}
        </div>
      </Card>
    </Link>
  );
}
