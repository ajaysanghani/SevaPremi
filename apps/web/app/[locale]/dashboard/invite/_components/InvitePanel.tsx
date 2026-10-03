'use client';

import { useEffect, useState } from 'react';
import { Award, Gift, MessageCircle, Share2, Sparkles } from 'lucide-react';
import { CopyButton } from '@/components/CopyButton';
import { Link } from '@/i18n/routing';

export type ReferralEntry = { name: string; when: string; points: number };

// Recognition milestones (not redeemable — HR6 non-custody / points-only).
const MILESTONES = [1, 5, 10, 25, 50];

const PANEL = 'rounded-2xl border border-border bg-surface-raised p-6 shadow-sm';

export function InvitePanel({
  inviteLink,
  username,
  points,
  clicks,
  joined,
  totalPoints,
  timeline,
}: {
  inviteLink: string | null;
  username: string;
  points: number;
  clicks: number;
  joined: number;
  totalPoints: number;
  timeline: ReferralEntry[];
}) {
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  if (!inviteLink) {
    return (
      <div className={PANEL}>
        <h2 className="text-ink text-xl font-semibold tracking-tight">Invite &amp; Earn</h2>
        <p className="text-ink-muted mt-2 text-sm">
          Finish setting up your profile to get a personal invite link.
        </p>
        <Link
          href={`/u/${username}/edit` as never}
          className="bg-brand-700 hover:bg-brand-800 mt-4 inline-flex min-h-[44px] items-center rounded-full px-5 text-sm font-semibold text-white"
        >
          Complete your profile
        </Link>
      </div>
    );
  }

  const shareText = `Join me on SevaPremi — let's meet neighbours and solve local problems together.`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${inviteLink}`)}`;
  const nextMilestone = MILESTONES.find((m) => m > joined) ?? null;

  function nativeShare() {
    if (typeof navigator !== 'undefined' && navigator.share && inviteLink) {
      void navigator
        .share({ title: 'SevaPremi', text: shareText, url: inviteLink })
        .catch(() => {});
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero — the link + share actions */}
      <section className={PANEL} aria-labelledby="invite-heading">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="invite-heading" className="text-ink text-xl font-semibold tracking-tight">
              Invite &amp; Earn
            </h2>
            <p className="text-ink-muted mt-1 text-sm">
              Share your link. When a neighbour joins, you both help your community grow.
            </p>
          </div>
          <Gift className="text-brand-400 mt-1 shrink-0" size={24} aria-hidden="true" />
        </div>

        <label htmlFor="invite-link" className="sr-only">
          Your invite link
        </label>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            id="invite-link"
            type="text"
            readOnly
            value={inviteLink}
            onFocus={(e) => e.currentTarget.select()}
            className="bg-surface border-border text-ink min-h-[44px] w-full flex-1 rounded-full border px-4 text-sm"
          />
          <CopyButton text={inviteLink} label="Copy link" copiedLabel="Copied!" />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-whatsapp hover:bg-whatsapp-hover inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-semibold text-white transition"
          >
            <MessageCircle size={16} aria-hidden="true" />
            Share on WhatsApp
          </a>
          {canShare && (
            <button
              type="button"
              onClick={nativeShare}
              className="border-border hover:bg-surface-sunken text-ink inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-sm font-medium transition"
            >
              <Share2 size={16} aria-hidden="true" />
              Share…
            </button>
          )}
        </div>
        <p className="text-ink-muted mt-3 text-xs">
          Tip: paste it into your building or locality WhatsApp group.
        </p>
      </section>

      {/* Stats trio */}
      <section className={`${PANEL} grid grid-cols-3 gap-4 text-center`} aria-label="Invite stats">
        <div>
          <p className="text-ink text-2xl font-bold tabular-nums">{joined}</p>
          <p className="text-ink-muted text-xs">Joined</p>
        </div>
        <div>
          <p className="text-ink text-2xl font-bold tabular-nums">{clicks}</p>
          <p className="text-ink-muted text-xs">Link opens</p>
        </div>
        <div>
          <p className="text-ink text-2xl font-bold tabular-nums">{totalPoints}</p>
          <p className="text-ink-muted text-xs">Points earned</p>
        </div>
      </section>

      {/* Milestones */}
      <section className={PANEL} aria-labelledby="milestones-heading">
        <div className="flex items-center gap-2">
          <Award className="text-brand-600" size={18} aria-hidden="true" />
          <h3 id="milestones-heading" className="text-ink text-sm font-semibold">
            Recognition milestones
          </h3>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {MILESTONES.map((m) => {
            const reached = joined >= m;
            return (
              <li
                key={m}
                className={[
                  'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-medium',
                  reached
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : 'border-border text-ink-muted',
                ].join(' ')}
              >
                {reached && <Sparkles size={12} aria-hidden="true" />}
                {m} invited
              </li>
            );
          })}
        </ul>
        <p className="text-ink-muted mt-3 text-xs">
          {nextMilestone
            ? `Invite ${nextMilestone - joined} more to reach the ${nextMilestone}-invite badge.`
            : 'Incredible — you’ve reached every milestone. Thank you for growing the movement.'}{' '}
          SevaPoints are recognition for growing SevaPremi — they aren’t redeemable for cash or
          membership.
        </p>
      </section>

      {/* Timeline */}
      <section className={PANEL} aria-labelledby="timeline-heading">
        <h3 id="timeline-heading" className="text-ink text-sm font-semibold">
          Who you’ve brought in
        </h3>
        {timeline.length === 0 ? (
          <p className="text-ink-muted mt-3 text-sm">
            No one has joined through your link yet. Share it above to get started.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[rgb(var(--border))]">
            {timeline.map((entry, i) => (
              <li key={i} className="flex items-center justify-between py-2.5">
                <div className="min-w-0">
                  <p className="text-ink truncate text-sm font-medium">{entry.name}</p>
                  {entry.when && <p className="text-ink-muted text-xs">Joined {entry.when}</p>}
                </div>
                {entry.points > 0 && (
                  <span className="text-brand-700 shrink-0 text-sm font-semibold tabular-nums">
                    +{entry.points}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Current points footer */}
      <p className="text-ink-muted text-center text-xs">
        Your SevaPoints balance: <span className="text-ink font-semibold">{points}</span>
      </p>
    </div>
  );
}
