'use client';

import { useCallback } from 'react';
import { ThumbsUp, ShieldCheck, Bookmark, Share2 } from 'lucide-react';
import { HelpAnchor } from './help-anchor';

export type ReactionKind = 'like' | 'verify' | 'save' | 'share';

export interface ReactionState {
  count: number;
  active: boolean;
}

export interface ReactionBarLabels {
  like: string;
  verify: string;
  save: string;
  share: string;
}

export interface ReactionBarProps {
  like: ReactionState;
  verify: ReactionState;
  save: ReactionState;
  share: ReactionState;
  onReact: (kind: ReactionKind) => void;
  labels: ReactionBarLabels;
  disabled?: boolean;
}

const KEY_MAP: Record<string, ReactionKind> = {
  l: 'like',
  v: 'verify',
  s: 'save',
  r: 'share',
};

const ICONS = {
  like: ThumbsUp,
  verify: ShieldCheck,
  save: Bookmark,
  share: Share2,
} as const;

const KINDS: ReactionKind[] = ['like', 'verify', 'save', 'share'];

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

export function ReactionBar({
  like,
  verify,
  save,
  share,
  onReact,
  labels,
  disabled = false,
}: ReactionBarProps) {
  const states: Record<ReactionKind, ReactionState> = { like, verify, save, share };

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const kind = KEY_MAP[e.key.toLowerCase()];
      if (kind) {
        e.preventDefault();
        onReact(kind);
      }
    },
    [disabled, onReact],
  );

  return (
    <div
      role="group"
      aria-label="Reactions"
      className="flex items-start gap-1"
      onKeyDown={handleKeyDown}
    >
      {KINDS.map((kind) => {
        const { count, active } = states[kind];
        const Icon = ICONS[kind];
        const label = labels[kind];

        const buttonClass = [
          'flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1',
          'transition-colors duration-150',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1',
          'focus-visible:outline-sevapremi-indigoDeep',
          'disabled:cursor-not-allowed disabled:opacity-40',
          active
            ? kind === 'verify'
              ? 'bg-sevapremi-khadi text-sevapremi-terracotta'
              : 'bg-sevapremi-khadi text-sevapremi-indigoDeep'
            : 'text-sevapremi-sageQuiet hover:bg-sevapremi-khadi hover:text-sevapremi-ink',
        ].join(' ');

        return (
          <div key={kind} className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              aria-label={label}
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onReact(kind)}
              className={buttonClass}
            >
              <Icon size={16} aria-hidden="true" />
              {count > 0 && (
                <span className="text-[11px] font-medium tabular-nums leading-none">
                  {formatCount(count)}
                </span>
              )}
            </button>

            {kind === 'verify' ? (
              <HelpAnchor slug="verify-reaction">
                <span className="text-sevapremi-sageQuiet text-xs leading-none">{label}</span>
              </HelpAnchor>
            ) : (
              <span className="text-sevapremi-sageQuiet text-xs leading-none">{label}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
