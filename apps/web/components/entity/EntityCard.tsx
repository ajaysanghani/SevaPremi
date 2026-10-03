import Image from 'next/image';
import { MapPin } from 'lucide-react';
import { Link } from '@/i18n/routing';

export type EntityPill = {
  slug: string;
  label: string;
  /** Optional tint class set, e.g. `bg-brand-50 text-brand-800`. */
  tint?: string;
};

export type EntityCardModel = {
  /** Stable key. */
  id: string;
  /** Locale-aware href (already includes the entity path, no locale prefix). */
  href: string;
  /** Display name / title. */
  name: string;
  /** Optional avatar (person) or logo (org). */
  imageUrl?: string | null;
  /** Persona / kind pills. */
  pills?: ReadonlyArray<EntityPill>;
  /** Short locality / place line. */
  locality?: string | null;
  /** Optional badge text (level for people, "Verified" for orgs). */
  badge?: string | null;
  /** Optional one-line description. */
  tagline?: string | null;
};

export type EntityCardProps = {
  model: EntityCardModel;
  kind: 'person' | 'org';
};

/**
 * Generic directory card for people (SevaSaathi) and organizations
 * (SevaOrganization). Presentational only — all data is resolved by the
 * caller. People use a circular avatar; orgs use a rounded logo tile.
 */
export function EntityCard({ model, kind }: EntityCardProps) {
  const isPerson = kind === 'person';
  return (
    <Link
      href={model.href as never}
      prefetch={false}
      className="focus-visible:outline-brand-600 group flex min-h-[44px] flex-col gap-3 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4 shadow-sm transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <div className="flex items-start gap-3">
        <span
          className={[
            'relative grid shrink-0 place-items-center overflow-hidden bg-[rgb(var(--muted))] text-sm font-semibold text-[rgb(var(--muted-foreground))]',
            isPerson ? 'h-12 w-12 rounded-full' : 'h-12 w-12 rounded-xl',
          ].join(' ')}
          aria-hidden={model.imageUrl ? undefined : 'true'}
        >
          {model.imageUrl ? (
            <Image src={model.imageUrl} alt="" fill sizes="48px" className="object-cover" />
          ) : (
            initials(model.name)
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-semibold text-[rgb(var(--foreground))]">{model.name}</p>
          {model.locality && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[rgb(var(--muted-foreground))]">
              <MapPin size={12} aria-hidden="true" />
              <span className="truncate">{model.locality}</span>
            </p>
          )}
        </div>
        {model.badge && (
          <span className="bg-brand-50 text-brand-800 dark:bg-brand-900/30 dark:text-brand-100 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold">
            {model.badge}
          </span>
        )}
      </div>

      {model.tagline && (
        <p className="line-clamp-2 text-sm text-[rgb(var(--muted-foreground))]">{model.tagline}</p>
      )}

      {model.pills && model.pills.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {model.pills.map((p) => (
            <li
              key={p.slug}
              className={[
                'rounded-full px-2 py-0.5 text-[11px] font-medium',
                p.tint ?? 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]',
              ].join(' ')}
            >
              {p.label}
            </li>
          ))}
        </ul>
      )}
    </Link>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}
