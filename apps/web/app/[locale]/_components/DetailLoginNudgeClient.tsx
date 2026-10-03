'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { useTrack } from '@sevapremi/analytics';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/client';

type EntityType = 'problem' | 'solver' | 'template';

export function DetailLoginNudgeClient({
  entityType,
  entityId,
  returnTo,
  locale,
}: {
  entityType: EntityType;
  entityId: string;
  returnTo: string;
  locale: string;
}) {
  const t = useTranslations('homeV3.detailNudge');
  const track = useTrack();
  const [decision, setDecision] = useState<'pending' | 'visible' | 'hidden'>('pending');
  const asideRef = useRef<HTMLElement>(null);
  const viewedRef = useRef(false);

  // Decide visibility client-side so the host page can stay static: hide for
  // dismissed entity types and for signed-in viewers; otherwise show.
  useEffect(() => {
    let cancelled = false;

    const dismissed = (() => {
      try {
        const raw = localStorage.getItem('sp.nudge_dismissed') ?? '';
        return new Set(raw.split(',').filter(Boolean)).has(entityType);
      } catch {
        return false;
      }
    })();

    if (dismissed) {
      setDecision('hidden');
      return;
    }

    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (!cancelled) setDecision(data.session ? 'hidden' : 'visible');
      })
      .catch(() => {
        if (!cancelled) setDecision('visible');
      });

    return () => {
      cancelled = true;
    };
  }, [entityType]);

  useEffect(() => {
    if (decision !== 'visible') return;
    const el = asideRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !viewedRef.current) {
          viewedRef.current = true;
          track({
            event: 'detail_login_nudge_viewed',
            locale,
            entity_type: entityType,
            entity_id: entityId,
            stage: 'discovery',
            viewer_personas: [],
          });
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [decision, entityType, entityId, locale, track]);

  function onDismiss() {
    try {
      const raw = localStorage.getItem('sp.nudge_dismissed') ?? '';
      const set = new Set(raw.split(',').filter(Boolean));
      set.add(entityType);
      localStorage.setItem('sp.nudge_dismissed', Array.from(set).join(','));
    } catch {
      // best-effort — dismissal simply won't persist if storage is unavailable
    }

    track({
      event: 'detail_login_nudge_dismissed',
      locale,
      entity_type: entityType,
      entity_id: entityId,
      stage: 'discovery',
      viewer_personas: [],
    });

    setDecision('hidden');
  }

  function onSignInClick() {
    track({
      event: 'detail_login_nudge_clicked',
      locale,
      entity_type: entityType,
      entity_id: entityId,
      stage: 'discovery',
      viewer_personas: [],
    });
  }

  if (decision !== 'visible') return null;

  const signInHref = `/${locale}/login?next=${encodeURIComponent(returnTo)}`;

  return (
    <aside
      ref={asideRef}
      role="region"
      aria-label={t('aria')}
      className="motion-safe:animate-in motion-safe:slide-in-from-bottom-2 fixed inset-x-0 bottom-0 z-40 border-t border-emerald-100 bg-white/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-white/80"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <p className="text-sm text-gray-700">{t(`${entityType}.title`)}</p>
        <div className="flex items-center gap-2">
          <Link
            href={signInHref as never}
            onClick={onSignInClick}
            className="inline-flex min-h-[44px] items-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            {t('signIn')}
          </Link>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t('dismiss')}
            className="grid h-11 w-11 place-items-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
