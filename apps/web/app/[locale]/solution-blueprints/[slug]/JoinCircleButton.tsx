'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { useTrack } from '@sevapremi/analytics';
import { joinActionCircle } from '@/app/[locale]/action-circles/[slug]/actions';

// Inline "Join" for the "Action Circles applying this blueprint" list (P3.13 Slice 4).
// Reuses the canonical joinActionCircle server action (auth + idempotency live there).
export function JoinCircleButton({
  circleId,
  circleSlug,
  locale,
}: {
  circleId: string;
  circleSlug: string;
  locale: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const track = useTrack();
  const router = useRouter();

  function onJoin() {
    setError(null);
    track({
      event: 'cta_join_circle',
      locale,
      entity_type: 'action_circle',
      entity_id: circleId,
      stage: 'solution_marketplace',
      viewer_personas: [],
    });
    startTransition(async () => {
      const res = await joinActionCircle(circleId, circleSlug);
      if (res.ok) {
        setJoined(true);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  if (joined) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Joined
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={onJoin}
        disabled={pending}
        className="inline-flex min-h-[44px] items-center rounded-md border border-[rgb(var(--brand-600))] px-3 py-1.5 text-sm font-semibold text-[rgb(var(--brand-700))] hover:bg-[rgb(var(--brand-600))] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-60"
      >
        {pending ? 'Joining…' : 'Join'}
      </button>
      {error && <span className="text-xs text-amber-700">{error}</span>}
    </span>
  );
}
