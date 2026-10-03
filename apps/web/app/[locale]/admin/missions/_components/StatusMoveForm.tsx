'use client';

import { useTransition } from 'react';
import { moveMissionStatus } from '../actions';

const LABEL: Record<string, string> = {
  active: 'Activate',
  stalled: 'Mark stalled',
  completed: 'Close',
  archived: 'Archive',
  draft: 'Back to draft',
};

const STYLE: Record<string, string> = {
  active: 'bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-emerald-500',
  stalled: 'bg-amber-500 text-white hover:bg-amber-600 focus-visible:outline-amber-400',
  completed: 'bg-gray-600 text-white hover:bg-gray-700 focus-visible:outline-gray-500',
  archived:
    'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus-visible:outline-gray-400',
  draft:
    'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus-visible:outline-gray-400',
};

type Props = {
  missionId: string;
  currentStatus: string;
  toStatus: string;
};

export function StatusMoveForm({ missionId, currentStatus, toStatus }: Props) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await moveMissionStatus({ missionId, toStatus, reason: undefined });
      if (!result.ok) alert(result.error);
    });
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleClick}
      aria-label={`Move mission from ${currentStatus} to ${toStatus}`}
      className={[
        'inline-flex min-h-[36px] items-center rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 disabled:opacity-50',
        STYLE[toStatus] ?? 'bg-gray-100 text-gray-700',
      ].join(' ')}
    >
      {isPending ? 'Saving…' : (LABEL[toStatus] ?? toStatus)}
    </button>
  );
}
