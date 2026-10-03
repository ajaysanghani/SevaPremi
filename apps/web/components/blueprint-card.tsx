// Solution Blueprint marketplace card — the richer surface for the
// /solution-marketplace rails and the /solution-blueprints gallery (P3.13,
// restyled P4.10). Shows a domain-tinted cover, title + tagline, author, a price
// chip, a verified badge, setup time, and social proof ("used by N Action
// Circles"). Pure presentation: callers map a `blueprint_card_view` row to
// BlueprintCardData (and optionally the blueprint's first tags_cache entry as
// `coverTag`) and resolve the cover URL.
//
// Self-contained (Link + next/image + lucide only) so it can be reused by the
// home rails, gallery grid, and collection pages without a data dependency.

import Image from 'next/image';
import {
  Accessibility,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  CloudRain,
  Copy,
  Droplets,
  FileText,
  HandCoins,
  HeartPulse,
  Landmark,
  Recycle,
  ShowerHead,
  Sun,
  Trees,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link } from '@/i18n/routing';

export type BlueprintCardData = {
  slug: string;
  title: string;
  tagline?: string | null;
  authorUsername?: string | null;
  coverUrl?: string | null;
  /** First tags_cache entry — drives the tinted placeholder cover. */
  coverTag?: string | null;
  durationDays?: number | null;
  isVerified?: boolean;
  actionCircleCount?: number;
  adoptedCount?: number;
  pricingMode?: 'free' | 'fixed' | 'pwyw' | null;
  pricePaise?: number | null;
};

function priceLabel(
  mode: BlueprintCardData['pricingMode'],
  paise: number | null | undefined,
): string {
  if (!mode || mode === 'free') return 'Free';
  if (mode === 'pwyw') return 'Pay what you wish';
  if (mode === 'fixed' && paise && paise > 0) {
    return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
  }
  return 'Free';
}

// Domain slug → tinted placeholder cover. Soft washes from the Tailwind default
// ramps; the icon carries the theme so covers read distinct at rail speed.
const COVER_THEMES: Array<{
  match: string[];
  icon: LucideIcon;
  bg: string;
  fg: string;
}> = [
  {
    match: ['water', 'groundwater', 'marine'],
    icon: Droplets,
    bg: 'from-sky-100 to-cyan-50',
    fg: 'text-sky-500/50',
  },
  {
    match: ['sanitation', 'wash'],
    icon: ShowerHead,
    bg: 'from-teal-100 to-emerald-50',
    fg: 'text-teal-500/50',
  },
  {
    match: ['waste', 'recycling', 'circular'],
    icon: Recycle,
    bg: 'from-emerald-100 to-lime-50',
    fg: 'text-emerald-500/50',
  },
  {
    match: ['energy', 'solar', 'climate'],
    icon: Sun,
    bg: 'from-amber-100 to-yellow-50',
    fg: 'text-amber-500/60',
  },
  {
    match: ['health', 'mental-health', 'nutrition'],
    icon: HeartPulse,
    bg: 'from-rose-100 to-orange-50',
    fg: 'text-rose-400/60',
  },
  {
    match: ['education', 'youth'],
    icon: BookOpen,
    bg: 'from-violet-100 to-indigo-50',
    fg: 'text-violet-400/60',
  },
  {
    match: ['environment', 'forestry', 'agriculture'],
    icon: Trees,
    bg: 'from-green-100 to-emerald-50',
    fg: 'text-green-600/50',
  },
  {
    match: ['disaster', 'flood', 'safety'],
    icon: CloudRain,
    bg: 'from-slate-200 to-sky-50',
    fg: 'text-slate-500/50',
  },
  {
    match: ['governance', 'rti'],
    icon: Landmark,
    bg: 'from-indigo-100 to-blue-50',
    fg: 'text-indigo-400/60',
  },
  {
    match: ['livelihood', 'gender'],
    icon: HandCoins,
    bg: 'from-orange-100 to-amber-50',
    fg: 'text-orange-500/50',
  },
  {
    match: ['accessibility', 'mobility', 'transport'],
    icon: Accessibility,
    bg: 'from-fuchsia-100 to-purple-50',
    fg: 'text-fuchsia-400/60',
  },
];

function coverTheme(tag: string | null | undefined) {
  if (tag) {
    const theme = COVER_THEMES.find((t) => t.match.includes(tag));
    if (theme) return theme;
  }
  return {
    icon: FileText,
    bg: 'from-saffron-100 to-orange-50',
    fg: 'text-saffron-400/60',
  };
}

export function BlueprintCard({
  card,
  /**
   * P4.17: `?age=…&place=…` from the gallery facets, so the reader's selection
   * arrives pre-applied on the blueprint's in-page participation lens. This is
   * what makes the gallery facets worth having — on their own they barely
   * narrow, since most blueprints serve every age.
   */
  lensQuery = '',
}: {
  card: BlueprintCardData;
  lensQuery?: string;
}) {
  const circles = card.actionCircleCount ?? 0;
  const price = priceLabel(card.pricingMode, card.pricePaise);
  const theme = coverTheme(card.coverTag);
  const CoverIcon = theme.icon;

  return (
    <Link
      href={`/solution-blueprints/${card.slug}${lensQuery}` as never}
      className="focus-visible:outline-ring block h-full rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <article className="bg-surface-raised flex h-full flex-col overflow-hidden rounded-2xl shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-md motion-safe:duration-200">
        <div className={`relative aspect-[16/10] bg-gradient-to-br ${theme.bg}`}>
          {card.coverUrl ? (
            <Image
              src={card.coverUrl}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 320px"
            />
          ) : (
            <span
              className={`absolute inset-0 grid place-items-center ${theme.fg}`}
              aria-hidden="true"
            >
              <CoverIcon className="h-10 w-10" strokeWidth={1.5} />
            </span>
          )}
          {card.isVerified && (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              <BadgeCheck className="h-3 w-3" aria-hidden="true" />
              Verified
            </span>
          )}
          <span className="text-ink absolute bottom-2 left-2 inline-flex items-center rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold shadow-sm ring-1 ring-black/5">
            {price}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-display text-ink line-clamp-2 text-[15px] font-bold leading-snug tracking-tight">
            {card.title}
          </h3>
          {card.tagline && (
            <p className="text-ink-muted mt-1.5 line-clamp-2 text-xs leading-relaxed">
              {card.tagline}
            </p>
          )}

          <div className="mt-auto flex items-center justify-between gap-2 pt-3.5 text-xs">
            <span className="text-ink-muted truncate">
              {card.authorUsername ? `@${card.authorUsername}` : 'SevaPremi'}
            </span>
            <span className="text-ink-muted flex shrink-0 items-center gap-2.5">
              {card.durationDays != null && (
                <span
                  className="inline-flex items-center gap-1"
                  aria-label={`About ${card.durationDays} days to set up`}
                >
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />~{card.durationDays}d
                </span>
              )}
              {circles > 0 && (
                <span
                  className="text-saffron-700 inline-flex items-center gap-1 font-semibold"
                  aria-label={`Used by ${circles} Action ${circles === 1 ? 'Circle' : 'Circles'}`}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {circles}
                </span>
              )}
              {(card.adoptedCount ?? 0) > 0 && (
                <span
                  className="inline-flex items-center gap-1 font-medium"
                  aria-label={`Adopted ${card.adoptedCount} times`}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {card.adoptedCount}
                </span>
              )}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
