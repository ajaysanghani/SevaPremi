import Link from 'next/link';
import { MapPin, Users, CalendarDays } from 'lucide-react';
import { Card } from '@sevapremi/ui';
import { formatDistance } from '@/lib/events/geo-distance';
import type { FormatChapter } from '@/lib/circle-formats/get-formats';

const dateFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  weekday: 'short',
  timeZone: 'Asia/Kolkata',
});

function nextSessionLabel(iso: string | null): string {
  if (!iso) return 'No upcoming session yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'No upcoming session yet';
  return `Next: ${dateFmt.format(d)}`;
}

function placeLabel(c: FormatChapter): string {
  const parts = [c.locality_name, c.district_name, c.state_name].filter(
    (p, i, arr): p is string => Boolean(p) && arr.indexOf(p) === i,
  );
  return parts.join(' · ');
}

/** Near→far list of a format's chapters. The list is pre-sorted by the RPC. */
export function ChapterList({ chapters, locale }: { chapters: FormatChapter[]; locale: string }) {
  return (
    <ul className="flex flex-col gap-3">
      {chapters.map((c) => (
        <li key={c.circle_id}>
          <Card className="flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href={`/${locale}/local-circles/${c.slug}`}
              className="focus-visible:outline-ring min-w-0 flex-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <p className="font-display text-ink text-base font-semibold">{c.name}</p>
              <p className="text-ink-muted mt-1 flex items-center gap-1.5 text-sm">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{placeLabel(c)}</span>
              </p>
            </Link>
            <div className="text-ink-muted flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              {c.distance_m != null ? (
                <span className="text-brand-700 font-semibold">
                  {formatDistance(c.distance_m / 1000)} away
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                {nextSessionLabel(c.next_session_at)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="size-3.5" aria-hidden="true" />
                {c.member_count}
              </span>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
