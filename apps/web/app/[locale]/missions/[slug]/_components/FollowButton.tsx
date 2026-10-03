'use client';

import { useState, useTransition } from 'react';
import { Flame, LogIn, CheckCircle2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { followMission, unfollowMission } from '../actions';

type Props = {
  missionId: string;
  missionSlug: string;
  locale: string;
  isFollowing: boolean;
  followerCount: number;
  userId: string | null;
};

export function FollowButton({
  missionId,
  missionSlug,
  locale,
  isFollowing: initialFollowing,
  followerCount: initialCount,
  userId,
}: Props) {
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialCount);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    const next = !following;
    setFollowing(next);
    setCount((c) => c + (next ? 1 : -1));
    startTransition(async () => {
      const result = next
        ? await followMission(missionId, missionSlug)
        : await unfollowMission(missionId, missionSlug);
      if (!result.ok) {
        setFollowing(!next);
        setCount((c) => c + (next ? -1 : 1));
      }
    });
  }

  if (!userId) {
    return (
      <Link
        href={`/login?next=/${locale}/missions/${missionSlug}` as never}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
      >
        <LogIn size={15} aria-hidden="true" />
        Sign in to follow
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-pressed={following}
      className={[
        'inline-flex min-h-[44px] items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
        following
          ? 'bg-[rgb(var(--brand-600))] text-white hover:bg-[rgb(var(--brand-700))]'
          : 'border border-[rgb(var(--border))] hover:bg-[rgb(var(--muted))]',
        isPending && 'opacity-60',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {following ? (
        <CheckCircle2 size={15} aria-hidden="true" />
      ) : (
        <Flame size={15} aria-hidden="true" />
      )}
      {following ? 'Following' : 'Follow'}
      {count > 0 && <span className="ml-0.5 text-xs opacity-75">{count}</span>}
    </button>
  );
}
