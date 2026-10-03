import { MapPin } from 'lucide-react';
import { SEVASHOP_CATEGORIES } from '@/lib/sahayog-bazaar/sample-catalog';

/**
 * An honest taste of what's coming, shown under the "opening soon" hero. Pure
 * read, no interactivity. On-token; no price-band emphasis, no placeholder art.
 */
export function SahayogBazaarSamples() {
  return (
    <div className="grid grid-cols-1 gap-6">
      {SEVASHOP_CATEGORIES.map((category) => (
        <section
          key={category.slug}
          id={category.slug}
          className="border-border bg-surface-raised rounded-2xl border p-6 shadow-sm ring-1 ring-black/5 sm:p-8"
        >
          <h3 className="text-ink font-display text-heading font-bold tracking-tight">
            {category.label_en}
          </h3>
          <p className="text-ink-muted mt-1 max-w-2xl text-sm leading-relaxed">
            {category.blurb_en}
          </p>
          <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {category.products.map((product) => (
              <li
                key={product.slug}
                className="border-border bg-surface flex flex-col rounded-2xl border p-4"
              >
                <h4 className="text-ink text-sm font-semibold leading-snug">{product.label_en}</h4>
                <p className="text-ink-muted mt-1.5 text-xs leading-relaxed">{product.blurb_en}</p>
                <dl className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <div className="flex items-baseline gap-1">
                    <dt className="sr-only">Price</dt>
                    <dd className="text-ink font-semibold">{product.price_band}</dd>
                  </div>
                  <div className="text-ink-muted flex items-center gap-1">
                    <MapPin size={12} aria-hidden="true" />
                    <dt className="sr-only">Origin</dt>
                    <dd>{product.origin}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
