'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Share2, ShieldCheck, ThumbsUp } from 'lucide-react';
import { buttonVariants } from '@sevapremi/ui';
import { useTrack } from '@sevapremi/analytics';
import { createClient } from '@/lib/supabase/client';

// §6.3 action row: the page's ONE solid primary + a ghost Share, with the
// trust facts that de-risk the commitment sitting right next to it (§5.2).
// The host page is ISR-static, so auth resolves client-side: anon viewers
// get the same "I can help" gated through /login?next=….
export function ProblemActionsClient({
  problemId,
  locale,
  returnTo,
  shareUrl,
  shareTitle,
  verifyCount,
  likeCount,
  className,
}: {
  problemId: string;
  locale: string;
  returnTo: string;
  shareUrl: string;
  shareTitle: string;
  verifyCount: number;
  likeCount: number;
  className?: string;
}) {
  const t = useTranslations('problemDetail');
  const track = useTrack();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (!cancelled) setAuthed(!!data.session);
      })
      .catch(() => {
        if (!cancelled) setAuthed(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const helpHref =
    authed === false ? `/${locale}/login?next=${encodeURIComponent(returnTo)}` : '#idea-form';

  function onHelpClick() {
    track({
      event: 'problem_help_clicked',
      locale,
      entity_type: 'problem',
      entity_id: problemId,
      stage: authed ? 'authed' : 'anon',
      viewer_personas: [],
    });
  }

  async function onShare() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, url: shareUrl });
        track({
          event: 'content_shared',
          entity_type: 'problem',
          entity_id: problemId,
          stage: 'native',
          locale,
          viewer_personas: [],
        });
        return;
      } catch {
        // user dismissed — fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      track({
        event: 'content_shared',
        entity_type: 'problem',
        entity_id: problemId,
        stage: 'copy',
        locale,
        viewer_personas: [],
      });
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className={className}>
      <a
        href={helpHref}
        onClick={onHelpClick}
        className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' })}
      >
        {t('iCanHelp')}
      </a>
      <button
        type="button"
        onClick={onShare}
        className={buttonVariants({ variant: 'ghost', tone: 'primary', size: 'md' })}
        aria-label={copied ? 'Link copied' : t('share')}
      >
        {copied ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
        {t('share')}
      </button>
      {(verifyCount > 0 || likeCount > 0) && (
        <span className="text-ink-muted text-meta flex items-center gap-3">
          {verifyCount > 0 && (
            <span className="flex items-center gap-1">
              <ShieldCheck size={14} aria-hidden="true" />
              {t('verifiedCount', { count: verifyCount.toLocaleString('en-IN') })}
            </span>
          )}
          {likeCount > 0 && (
            <span className="flex items-center gap-1">
              <ThumbsUp size={14} aria-hidden="true" />
              {t('likeCount', { count: likeCount.toLocaleString('en-IN') })}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
