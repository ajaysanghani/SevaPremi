'use client';

import { useTransition, useState } from 'react';
import { CheckCircle2, EyeOff } from 'lucide-react';
import { moderateStory } from '../actions';

type Props = {
  contentId: string;
  currentState: string;
};

export function ModerationButtons({ contentId, currentState }: Props) {
  const [isPending, startTransition] = useTransition();
  const [localState, setLocalState] = useState(currentState);
  const [error, setError] = useState<string | null>(null);

  function act(toState: 'visible' | 'hidden') {
    setError(null);
    startTransition(async () => {
      const result = await moderateStory({ contentId, toState });
      if (result.ok) {
        setLocalState(toState);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-2">
        {localState !== 'visible' && (
          <button
            onClick={() => act('visible')}
            disabled={isPending}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <CheckCircle2 size={13} aria-hidden="true" />
            Approve
          </button>
        )}
        {localState !== 'hidden' && (
          <button
            onClick={() => act('hidden')}
            disabled={isPending}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <EyeOff size={13} aria-hidden="true" />
            Hide
          </button>
        )}
        {localState === 'visible' && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <CheckCircle2 size={13} aria-hidden="true" />
            Published
          </span>
        )}
        {localState === 'hidden' && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
            <EyeOff size={13} aria-hidden="true" />
            Hidden
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
