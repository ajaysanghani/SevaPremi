import Link from 'next/link';
import { Card } from '@sevapremi/ui';
import type { CircleFormatWithCount } from '@/lib/circle-formats/get-formats';
import { formatIcon } from './format-icons';

/**
 * The "now showing" wall — a grid of formats. Each links to its detail page
 * where the localized chapters list near→far.
 */
export function FormatWall({
  formats,
  basePath,
  locale,
}: {
  formats: CircleFormatWithCount[];
  basePath: string; // e.g. /sneh-milan or /samaj-vikas/circles
  locale: string;
}) {
  if (formats.length === 0) {
    return (
      <p className="text-ink-muted bg-surface-raised rounded-2xl p-6 text-sm shadow-sm ring-1 ring-black/5">
        No formats are published yet. Check back soon — or start one in your locality.
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {formats.map((f) => {
        const Icon = formatIcon(f.icon);
        const chapters =
          f.chapter_count === 0
            ? 'Be the first to start one'
            : `${f.chapter_count} ${f.chapter_count === 1 ? 'place' : 'places'}`;
        return (
          <li key={f.id}>
            <Card className="flex-col p-5">
              <Link
                href={`/${locale}${basePath}/${f.slug}`}
                className="focus-visible:outline-ring flex h-full flex-col gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className="bg-brand-50 text-brand-700 flex size-11 items-center justify-center rounded-full">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-display text-ink text-lg font-semibold">{f.name}</span>
                {f.tagline ? <span className="text-ink-muted text-sm">{f.tagline}</span> : null}
                <span className="text-ink-muted mt-auto pt-2 text-xs font-semibold uppercase tracking-wider">
                  {chapters}
                </span>
              </Link>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
