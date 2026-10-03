'use client';

import { useState, useTransition } from 'react';
import { ChevronUp } from 'lucide-react';
import { toggleVote } from '../actions';

type Props = {
  featureRequestId: string;
  initialCount: number;
  initialVoted: boolean;
  isSignedIn: boolean;
  voteLabel: string;
  votedLabel: string;
};

export function VoteButton({
  featureRequestId,
  initialCount,
  initialVoted,
  isSignedIn,
  voteLabel,
  votedLabel,
}: Props) {
  const [voted, setVoted] = useState(initialVoted);
  const [count, setCount] = useState(initialCount);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!isSignedIn) return;

    const nextVoted = !voted;
    // Optimistic update
    setVoted(nextVoted);
    setCount((c) => (nextVoted ? c + 1 : Math.max(c - 1, 0)));

    startTransition(async () => {
      const result = await toggleVote(featureRequestId);
      if (!result.ok) {
        // Revert optimistic update on error
        setVoted(voted);
        setCount(count);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending || !isSignedIn}
      aria-pressed={voted}
      title={isSignedIn ? undefined : 'Sign in to vote'}
      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-50 ${
        voted
          ? 'border-blue-300 bg-blue-50 text-blue-700'
          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
      }`}
    >
      <ChevronUp className="h-4 w-4" aria-hidden="true" />
      <span>{voted ? votedLabel : voteLabel}</span>
      <span className="font-semibold">{count}</span>
    </button>
  );
}
