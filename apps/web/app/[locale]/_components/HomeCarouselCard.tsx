import Image from 'next/image';
import { ArrowRight, MapPin, ShieldCheck, ThumbsUp, Users } from 'lucide-react';
import { Card, CardMedia, Chip, toCategoryChipTone } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import type { ProblemCard, EventCard, StoryCard } from '@/lib/home-carousels';

export type CarouselStatLabels = {
  likes: string;
  verified: string;
  going: string;
  readStory: string;
  /** 1-indexed severity → display label ('' for index 0). */
  severity: string[];
};

type CardProps =
  | { kind: 'problem'; card: ProblemCard; index: number; locale: string; ctaLabel: string; labels: CarouselStatLabels } // prettier-ignore
  | { kind: 'event'; card: EventCard; index: number; locale: string; ctaLabel: string; labels: CarouselStatLabels } // prettier-ignore
  | { kind: 'story'; card: StoryCard; index: number; locale: string; ctaLabel: string; labels: CarouselStatLabels }; // prettier-ignore

function relativeAge(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function FactLine({ children, push = true }: { children: React.ReactNode; push?: boolean }) {
  return (
    <div
      className={`text-meta text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 ${push ? 'mt-auto' : ''}`}
    >
      {children}
    </div>
  );
}

// Unit-card contract (§6.1): real media or none, subhead title, ≥2 live facts,
// ≤2 chips, ≤1 quiet action. The whole card is one <Link>, so the action is a
// styled <span>, never a nested anchor.
function ProblemCardInner({
  card,
  ctaLabel,
  labels,
}: {
  card: ProblemCard;
  ctaLabel: string;
  labels: CarouselStatLabels;
}) {
  const severityLabel = labels.severity[card.severity] ?? '';
  return (
    <Card className="flex-col overflow-hidden">
      {card.coverImageUrl && (
        <CardMedia>
          <Image
            src={card.coverImageUrl}
            alt={card.coverImageAlt}
            width={432}
            height={270}
            sizes="(max-width: 640px) 75vw, (max-width: 1024px) 44vw, 28vw"
            className="h-full w-full object-cover"
          />
        </CardMedia>
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip tone={toCategoryChipTone(card.category)}>{card.category.replace(/_/g, ' ')}</Chip>
          {severityLabel && <Chip tone="label">{severityLabel}</Chip>}
        </div>
        <h3 className="text-subhead text-ink mt-2.5 line-clamp-2 font-semibold">{card.title}</h3>
        <FactLine>
          {card.localityName && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {card.localityName}
            </span>
          )}
          {card.verifyCount > 0 ? (
            <span
              className="inline-flex items-center gap-1"
              aria-label={`${card.verifyCount} ${labels.verified}`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {card.verifyCount} {labels.verified}
            </span>
          ) : card.likeCount > 0 ? (
            <span
              className="inline-flex items-center gap-1"
              aria-label={`${card.likeCount} ${labels.likes}`}
            >
              <ThumbsUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {card.likeCount}
            </span>
          ) : null}
          <span>{relativeAge(card.createdAt)}</span>
        </FactLine>
        {ctaLabel && (
          <div className="mt-3 flex justify-end">
            <span className="text-meta text-brand-700 group-hover:text-brand-800 font-semibold">
              {ctaLabel}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}

function EventCardInner({
  card,
  locale,
  labels,
}: {
  card: EventCard;
  locale: string;
  labels: CarouselStatLabels;
}) {
  const startDate = new Date(card.startsAt);
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric' }).format(startDate);
  const month = new Intl.DateTimeFormat(locale, { month: 'short' }).format(startDate);

  return (
    <Card className="flex-col p-4">
      <div className="flex items-start gap-3">
        {/* Date tile — terracotta identity moment on saffron tint (§5.1). */}
        <div className="bg-saffron-50 text-terracotta-700 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg">
          <span className="text-lg font-bold leading-none">{day}</span>
          <span className="mt-0.5 text-xs font-semibold leading-none">{month}</span>
        </div>
        <h3 className="text-subhead text-ink line-clamp-3 min-w-0 flex-1 font-semibold">
          {card.title}
        </h3>
      </div>
      <FactLine push={false}>
        {card.localityName && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">{card.localityName}</span>
          </span>
        )}
        {card.rsvpCount > 0 && (
          <span
            className="inline-flex items-center gap-1"
            aria-label={`${card.rsvpCount} ${labels.going}`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {card.capacity != null ? `${card.rsvpCount}/${card.capacity}` : card.rsvpCount}{' '}
            {labels.going}
          </span>
        )}
      </FactLine>
    </Card>
  );
}

const STORY_KIND_META = {
  success: { tone: 'success', label: 'Success' },
  failure: { tone: 'failure', label: 'Failure' },
  interim: { tone: 'interim', label: 'Interim' },
} as const;

function StoryCardInner({ card, labels }: { card: StoryCard; labels: CarouselStatLabels }) {
  const meta = STORY_KIND_META[card.storyKind] ?? STORY_KIND_META.interim;

  return (
    <Card className="flex-col p-4">
      <Chip tone={meta.tone}>
        {meta.label}
        {card.isFinal && <span>· Final</span>}
      </Chip>
      <h3 className="text-subhead text-ink mt-2.5 line-clamp-3 font-semibold">{card.title}</h3>
      <FactLine>
        {card.localityName && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">{card.localityName}</span>
          </span>
        )}
        <span>{relativeAge(card.createdAt)}</span>
      </FactLine>
      <div className="mt-3 flex justify-end">
        <span className="text-meta text-brand-700 group-hover:text-brand-800 inline-flex items-center gap-1 font-semibold">
          {labels.readStory}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Card>
  );
}

export function HomeCarouselCard(props: CardProps) {
  const { kind, card, index, locale, ctaLabel, labels } = props;

  let href: string;
  if (kind === 'problem') {
    href = `/problems/${card.slug}`;
  } else if (kind === 'event') {
    href = `/sneh-milan/${card.slug}`;
  } else {
    href = `/stories/${card.slug}`;
  }

  return (
    <li
      data-card-id={card.id}
      data-card-position={index}
      className="w-[75%] shrink-0 snap-start sm:w-[44%] lg:w-[28%]"
    >
      <Link
        href={href as never}
        prefetch={index < 6}
        className="focus-visible:outline-ring group block h-full rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {kind === 'problem' && <ProblemCardInner card={card} ctaLabel={ctaLabel} labels={labels} />}
        {kind === 'event' && <EventCardInner card={card} locale={locale} labels={labels} />}
        {kind === 'story' && <StoryCardInner card={card} labels={labels} />}
      </Link>
    </li>
  );
}
