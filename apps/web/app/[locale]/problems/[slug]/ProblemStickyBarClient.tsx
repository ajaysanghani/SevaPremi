'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Share2 } from 'lucide-react';
import { StickyActionBar, buttonVariants } from '@sevapremi/ui';
import { useTrack } from '@sevapremi/analytics';
import { createClient } from '@/lib/supabase/client';

// The page's single sticky bar (§6.5): one primary "I can help" for members,
// the same slot becomes "Sign in to help" for anon viewers — replacing the
// old DetailLoginNudgeClient bar so fixed bars never stack. Sits directly
// above the global mobile tab bar (h-14 + safe-area inset).
const ABOVE_TAB_BAR = 'bottom-[calc(3.5rem+env(safe-area-inset-bottom))]';

export function ProblemStickyBarClient({
  problemId,
  locale,
  returnTo,
  shareUrl,
  shareTitle,
}: {
  problemId: string;
  locale: string;
  returnTo: string;
  shareUrl: string;
  shareTitle: string;
}) {
  const t = useTranslations('problemDetail');
  const track = useTrack();
  const [decision, setDecision] = useState<'pending' | 'anon' | 'authed' | 'hidden'>('pending');

  // Same dismissal store as DetailLoginNudgeClient so earlier dismissals carry over.
  useEffect(() => {
    let cancelled = false;

    const dismissed = (() => {
      try {
        const raw = localStorage.getItem('sp.nudge_dismissed') ?? '';
        return new Set(raw.split(',').filter(Boolean)).has('problem');
      } catch {
        return false;
      }
    })();

    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (cancelled) return;
        if (data.session) setDecision('authed');
        else setDecision(dismissed ? 'hidden' : 'anon');
      })
      .catch(() => {
        if (!cancelled) setDecision(dismissed ? 'hidden' : 'anon');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (decision !== 'anon') return;
    track({
      event: 'detail_login_nudge_viewed',
      locale,
      entity_type: 'problem',
      entity_id: problemId,
      stage: 'discovery',
      viewer_personas: [],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once when the anon bar appears
  }, [decision]);

  if (decision === 'pending' || decision === 'hidden') return null;

  if (decision === 'anon') {
    return (
      <StickyActionBar
        variant="anon"
        className={ABOVE_TAB_BAR}
        signInLabel={t('signInToHelp')}
        signInHref={`/${locale}/login?next=${encodeURIComponent(returnTo)}`}
        onSignInClick={() =>
          track({
            event: 'detail_login_nudge_clicked',
            locale,
            entity_type: 'problem',
            entity_id: problemId,
            stage: 'discovery',
            viewer_personas: [],
          })
        }
        onDismiss={() => {
          try {
            const raw = localStorage.getItem('sp.nudge_dismissed') ?? '';
            const set = new Set(raw.split(',').filter(Boolean));
            set.add('problem');
            localStorage.setItem('sp.nudge_dismissed', Array.from(set).join(','));
          } catch {
            // best-effort — dismissal simply won't persist
          }
          track({
            event: 'detail_login_nudge_dismissed',
            locale,
            entity_type: 'problem',
            entity_id: problemId,
            stage: 'discovery',
            viewer_personas: [],
          });
          setDecision('hidden');
        }}
      />
    );
  }

  async function onShare() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, url: shareUrl });
        return;
      } catch {
        // user dismissed — fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <StickyActionBar className={ABOVE_TAB_BAR}>
      <a
        href="#idea-form"
        onClick={() =>
          track({
            event: 'problem_help_clicked',
            locale,
            entity_type: 'problem',
            entity_id: problemId,
            stage: 'authed',
            viewer_personas: [],
          })
        }
        className={`${buttonVariants({ variant: 'solid', tone: 'primary', size: 'sm' })} flex-1`}
      >
        {t('iCanHelp')}
      </a>
      <button
        type="button"
        onClick={onShare}
        aria-label={t('share')}
        className="text-ink-muted hover:bg-surface-sunken flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      >
        <Share2 size={18} aria-hidden="true" />
      </button>
    </StickyActionBar>
  );
}
