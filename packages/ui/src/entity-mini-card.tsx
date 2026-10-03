'use client';

import { Building2, Calendar, MapPin, ShieldCheck, Target, ThumbsUp, Users } from 'lucide-react';

// One card, all entity variants — fold PostMiniCard's look into variant="problem".
// packages/ui is dumb: no routing, no data fetching, href passed by caller.

export type ProblemCardData = {
  id: string;
  slug: string;
  title: string | null;
  excerpt: string | null;
  localityName: string | null;
  likeCount: number;
  verifyCount: number;
  createdAt: string;
};

export type CircleCardData = {
  id: string;
  slug: string;
  name: string;
  status: string;
  memberCount: number;
  changeleaderCount: number;
};

export type MissionCardData = {
  id: string;
  slug: string;
  name: string;
  status: string;
  scopeLayer: string | null;
  circleCount: number;
  memberCount: number;
};

export type EventCardData = {
  id: string;
  slug: string;
  name: string;
  startsAt: string;
  localityName: string | null;
  format: string | null;
};

export type OrgCardData = {
  id: string;
  name: string;
  mandateType: string | null;
  localityName: string | null;
};

export type MemberCardData = {
  id: string;
  slug: string;
  displayName: string;
  /** Two-letter initials shown as the avatar fallback. */
  initials: string;
  primaryPersona: string | null;
  localityName: string | null;
};

export type BlueprintCardData = {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  isVerified: boolean;
  adoptedCount: number;
  actionCircleCount: number;
  /** 'here' = curated for a problem raised in this locality; 'replicated' = proven at a sibling archetype locality. */
  source: 'here' | 'replicated';
};

export type EntityMiniCardProps =
  | { variant: 'problem'; href: string; data: ProblemCardData }
  | { variant: 'circle'; href: string; data: CircleCardData }
  | { variant: 'mission'; href: string; data: MissionCardData }
  | { variant: 'event'; href: string; data: EventCardData }
  | { variant: 'org'; href: string; data: OrgCardData }
  | { variant: 'member'; href: string; data: MemberCardData }
  | { variant: 'blueprint'; href: string; data: BlueprintCardData };

const STATUS_LABEL: Record<string, string> = {
  recruiting: 'Recruiting',
  running: 'Running',
  stalled: 'Stalled',
  completed: 'Completed',
  draft: 'Draft',
  proposed: 'Proposed',
  active: 'Active',
  paused: 'Paused',
};

const STATUS_CLASS: Record<string, string> = {
  recruiting: 'bg-success/10 text-success',
  running: 'bg-blue-50 text-blue-700',
  stalled: 'bg-amber-50 text-amber-700',
  completed: 'bg-gray-100 text-gray-600',
  active: 'bg-blue-50 text-blue-700',
  proposed: 'bg-purple-50 text-purple-700',
};

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_CLASS[status] ?? 'bg-gray-100 text-gray-600';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const card =
  'group block rounded-2xl ring-1 ring-black/5 bg-surface-raised p-4 hover:ring-primary/30 hover:shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring';

export function EntityMiniCard(props: EntityMiniCardProps) {
  if (props.variant === 'problem') {
    const { href, data } = props;
    return (
      <a href={href} className={card}>
        <p className="text-ink group-hover:text-primary line-clamp-2 text-sm font-medium">
          {data.title ?? 'Untitled'}
        </p>
        {data.excerpt && (
          <p className="text-ink-muted mt-1 line-clamp-2 text-xs">{data.excerpt.slice(0, 140)}</p>
        )}
        <div className="text-ink-muted mt-2 flex items-center gap-3 text-xs">
          {data.localityName && (
            <span className="flex items-center gap-1">
              <MapPin size={11} aria-hidden="true" />
              {data.localityName}
            </span>
          )}
          <span className="flex items-center gap-1">
            <ThumbsUp size={11} aria-hidden="true" />
            {data.likeCount}
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck size={11} aria-hidden="true" />
            {data.verifyCount}
          </span>
          <span className="ml-auto">{relativeTime(data.createdAt)}</span>
        </div>
      </a>
    );
  }

  if (props.variant === 'circle') {
    const { href, data } = props;
    return (
      <a href={href} className={card}>
        <div className="flex items-start justify-between gap-2">
          <p className="text-ink group-hover:text-primary line-clamp-2 text-sm font-medium">
            {data.name}
          </p>
          <StatusBadge status={data.status} />
        </div>
        <div className="text-ink-muted mt-2 flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1">
            <Users size={11} aria-hidden="true" />
            {data.memberCount} members
          </span>
          <span className="flex items-center gap-1">
            <Target size={11} aria-hidden="true" />
            {data.changeleaderCount} leaders
          </span>
        </div>
      </a>
    );
  }

  if (props.variant === 'mission') {
    const { href, data } = props;
    return (
      <a href={href} className={card}>
        <div className="flex items-start justify-between gap-2">
          <p className="text-ink group-hover:text-primary line-clamp-2 text-sm font-medium">
            {data.name}
          </p>
          <StatusBadge status={data.status} />
        </div>
        <div className="text-ink-muted mt-2 flex items-center gap-3 text-xs">
          {data.scopeLayer && (
            <span className="capitalize">{data.scopeLayer.replace(/_/g, ' ')}</span>
          )}
          <span className="flex items-center gap-1">
            <Users size={11} aria-hidden="true" />
            {data.memberCount}
          </span>
          <span className="flex items-center gap-1">
            <Target size={11} aria-hidden="true" />
            {data.circleCount} circles
          </span>
        </div>
      </a>
    );
  }

  if (props.variant === 'event') {
    const { href, data } = props;
    return (
      <a href={href} className={card}>
        <p className="text-ink group-hover:text-primary line-clamp-2 text-sm font-medium">
          {data.name}
        </p>
        <div className="text-ink-muted mt-2 flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1">
            <Calendar size={11} aria-hidden="true" />
            {formatEventDate(data.startsAt)}
          </span>
          {data.localityName && (
            <span className="flex items-center gap-1">
              <MapPin size={11} aria-hidden="true" />
              {data.localityName}
            </span>
          )}
          {data.format && <span className="capitalize">{data.format.replace(/_/g, ' ')}</span>}
        </div>
      </a>
    );
  }

  if (props.variant === 'member') {
    const { href, data } = props;
    return (
      <a href={href} className={card}>
        <div className="flex items-start gap-3">
          <div className="bg-surface-sunken text-ink-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
            {data.initials}
          </div>
          <div className="min-w-0">
            <p className="text-ink group-hover:text-primary truncate text-sm font-medium">
              {data.displayName}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {data.primaryPersona && (
                <span className="bg-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold">
                  {data.primaryPersona}
                </span>
              )}
              {data.localityName && (
                <span className="text-ink-muted flex items-center gap-1 text-xs">
                  <MapPin size={10} aria-hidden="true" />
                  {data.localityName}
                </span>
              )}
            </div>
          </div>
        </div>
      </a>
    );
  }

  if (props.variant === 'blueprint') {
    const { href, data } = props;
    return (
      <a href={href} className={card}>
        <div className="flex items-start justify-between gap-2">
          <p className="text-ink group-hover:text-primary line-clamp-2 text-sm font-medium">
            {data.title}
          </p>
          {data.isVerified && (
            <ShieldCheck size={14} className="text-success mt-0.5 shrink-0" aria-label="Verified" />
          )}
        </div>
        {data.tagline && <p className="text-ink-muted mt-1 line-clamp-2 text-xs">{data.tagline}</p>}
        <div className="text-ink-muted mt-2 flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1">
            <Target size={11} aria-hidden="true" />
            {data.adoptedCount} adopted
          </span>
          {data.source === 'replicated' && (
            <span className="bg-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold">
              Proven at a similar place
            </span>
          )}
        </div>
      </a>
    );
  }

  // variant === 'org'
  const { href, data } = props;
  return (
    <a href={href} className={card}>
      <p className="text-ink group-hover:text-primary line-clamp-2 text-sm font-medium">
        {data.name}
      </p>
      <div className="text-ink-muted mt-2 flex items-center gap-3 text-xs">
        {data.mandateType && (
          <span className="flex items-center gap-1">
            <Building2 size={11} aria-hidden="true" />
            {data.mandateType}
          </span>
        )}
        {data.localityName && (
          <span className="flex items-center gap-1">
            <MapPin size={11} aria-hidden="true" />
            {data.localityName}
          </span>
        )}
      </div>
    </a>
  );
}
