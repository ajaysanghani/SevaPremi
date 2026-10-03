// Curated-collection card shared by /solution-marketplace (featured rail) and
// /solution-marketplace/collections (index grid). Pure presentation: callers pass
// the collection row + item count. The glyph is keyword-derived from the slug so
// editorial collections get a themed icon without a DB field.

import {
  ArrowRight,
  CloudRain,
  Droplets,
  Layers,
  Rocket,
  Sprout,
  type LucideIcon,
} from 'lucide-react';
import { Link } from '@/i18n/routing';

export type CollectionCardData = {
  slug: string;
  title: string;
  description: string | null;
  /** Omit (undefined) to hide the count line entirely. */
  count?: number;
};

function collectionGlyph(slug: string, title: string): LucideIcon {
  const hay = `${slug} ${title}`.toLowerCase();
  if (hay.includes('water') || hay.includes('sanitation')) return Droplets;
  if (hay.includes('monsoon') || hay.includes('flood')) return CloudRain;
  if (hay.includes('90') || hay.includes('first') || hay.includes('start')) return Rocket;
  if (hay.includes('green') || hay.includes('climate')) return Sprout;
  return Layers;
}

export function CollectionCard({ card }: { card: CollectionCardData }) {
  const Glyph = collectionGlyph(card.slug, card.title);
  return (
    <Link
      href={`/solution-marketplace/collections/${card.slug}` as never}
      className="focus-visible:outline-ring group block h-full rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <article className="bg-surface-sunken flex h-full flex-col rounded-2xl p-5 ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-md motion-safe:duration-200">
        <span
          className="bg-sevapremi-saffronRule/10 text-saffron-700 inline-flex h-11 w-11 items-center justify-center rounded-xl"
          aria-hidden="true"
        >
          <Glyph className="h-5 w-5" />
        </span>
        <h3 className="font-display text-ink text-heading mt-3 font-bold tracking-tight">
          {card.title}
        </h3>
        {card.description && (
          <p className="text-ink-muted mt-1.5 line-clamp-3 text-sm leading-relaxed">
            {card.description}
          </p>
        )}
        <span className="text-brand-700 mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold">
          {card.count != null
            ? `${card.count} ${card.count === 1 ? 'blueprint' : 'blueprints'}`
            : 'View collection'}
          <ArrowRight
            className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </article>
    </Link>
  );
}
