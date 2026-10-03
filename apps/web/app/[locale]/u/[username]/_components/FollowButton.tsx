'use client';

import { useState, useTransition } from 'react';
import { UserPlus, UserCheck } from 'lucide-react';
import { buttonVariants, cn } from '@sevapremi/ui';
import { toggleProfileFollow } from '../actions';

type Props = {
  profileId: string;
  initialFollowing: boolean;
};

export function FollowButton({ profileId, initialFollowing }: Props) {
  const [following, setFollowing] = useState(initialFollowing);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      const res = await toggleProfileFollow(profileId);
      if (res.ok && typeof res.following === 'boolean') setFollowing(res.following);
    });
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-pressed={following}
      className={cn(
        following
          ? buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' })
          : buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' }),
      )}
    >
      {following ? (
        <>
          <UserCheck size={16} aria-hidden="true" /> Following
        </>
      ) : (
        <>
          <UserPlus size={16} aria-hidden="true" /> Follow
        </>
      )}
    </button>
  );
}
