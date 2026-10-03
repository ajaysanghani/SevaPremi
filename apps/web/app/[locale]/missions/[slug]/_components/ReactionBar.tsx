'use client';

import { useState, useTransition } from 'react';
import { Heart, Bookmark, Share2 } from 'lucide-react';
import { addMissionReaction, removeMissionReaction } from '../actions';

type ReactionKind = 'like' | 'save' | 'share';

type Props = {
  missionId: string;
  missionSlug: string;
  likeCount: number;
  saveCount: number;
  shareCount: number;
  userReactions: ReactionKind[];
  userId: string | null;
};

const REACTION_DEFS: { kind: ReactionKind; label: string; Icon: React.ElementType }[] = [
  { kind: 'like', label: 'Like', Icon: Heart },
  { kind: 'save', label: 'Save', Icon: Bookmark },
  { kind: 'share', label: 'Share', Icon: Share2 },
];

export function ReactionBar({
  missionId,
  missionSlug,
  likeCount,
  saveCount,
  shareCount,
  userReactions: initialReactions,
  userId,
}: Props) {
  const [counts, setCounts] = useState({ like: likeCount, save: saveCount, share: shareCount });
  const [active, setActive] = useState<Set<ReactionKind>>(new Set(initialReactions));
  const [, startTransition] = useTransition();

  function handleReaction(kind: ReactionKind) {
    if (!userId) return;
    const isActive = active.has(kind);
    const next = new Set(active);
    if (isActive) {
      next.delete(kind);
    } else {
      next.add(kind);
    }
    setActive(next);
    setCounts((c) => ({ ...c, [kind]: Math.max(0, c[kind] + (isActive ? -1 : 1)) }));

    startTransition(async () => {
      const result = isActive
        ? await removeMissionReaction(missionId, missionSlug, kind)
        : await addMissionReaction(missionId, missionSlug, { kind });
      if (!result.ok) {
        setActive(active);
        setCounts({ like: likeCount, save: saveCount, share: shareCount });
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Reactions">
      {REACTION_DEFS.map(({ kind, label, Icon }) => {
        const isActive = active.has(kind);
        return (
          <button
            key={kind}
            type="button"
            onClick={() => handleReaction(kind)}
            disabled={!userId}
            aria-pressed={isActive}
            title={
              userId
                ? isActive
                  ? `Remove ${label.toLowerCase()}`
                  : label
                : `Sign in to ${label.toLowerCase()}`
            }
            className={[
              'inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
              isActive
                ? 'bg-[rgb(var(--brand-50))] text-[rgb(var(--brand-700))] ring-1 ring-[rgb(var(--brand-300))]'
                : 'border border-[rgb(var(--border))] text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]',
              !userId && 'cursor-default opacity-50',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <Icon size={14} aria-hidden="true" />
            <span>{label}</span>
            {counts[kind] > 0 && <span className="ml-0.5 text-xs opacity-75">{counts[kind]}</span>}
          </button>
        );
      })}
    </div>
  );
}
