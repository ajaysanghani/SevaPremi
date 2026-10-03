'use client';

import { useState, useTransition } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { useTrack } from '@sevapremi/analytics';
import { toggleEntityFollow } from '@/lib/hub/actions';

type Props = {
  entityType: 'locality' | 'category' | 'tag';
  entityId: string;
  entitySlug: string;
  initialFollowing: boolean;
};

export function FollowEntityButton({ entityType, entityId, entitySlug, initialFollowing }: Props) {
  const [following, setFollowing] = useState(initialFollowing);
  const [isPending, startTransition] = useTransition();
  const track = useTrack();

  function handleToggle() {
    startTransition(async () => {
      const res = await toggleEntityFollow(entityType, entityId);
      if (res.ok) {
        setFollowing(res.following);
        track({
          event: 'follow_toggled',
          entity_type: entityType,
          entity_id: entitySlug,
          stage: res.following ? 'followed' : 'unfollowed',
          locale: 'en',
          viewer_personas: [],
        });
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-pressed={following}
      className={[
        'inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400',
        following
          ? 'border border-[rgb(var(--border))] hover:bg-[rgb(var(--muted))]'
          : 'bg-emerald-600 text-white hover:bg-emerald-700',
      ].join(' ')}
    >
      {following ? (
        <>
          <BellOff size={15} aria-hidden="true" /> Following
        </>
      ) : (
        <>
          <Bell size={15} aria-hidden="true" /> Follow
        </>
      )}
    </button>
  );
}
