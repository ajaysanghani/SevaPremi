'use client';

import { useState, useTransition, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { EmptyStateCoach, HelpAnchor, SectionHeader } from '@sevapremi/ui';
import { createClient } from '@/lib/supabase/client';
import {
  linkStakeholder,
  unlinkStakeholder,
  notifyStakeholder,
  searchStakeholders,
} from '../../stakeholders/actions';

const RELEVANCE_ORDER = ['owner', 'notified', 'follower'] as const;

export type LinkedStakeholder = {
  stakeholder_id: string;
  name: string;
  slug: string;
  role: string;
  verified: boolean;
  relevance: 'owner' | 'notified' | 'follower';
  notified_at: string | null;
  added_by: string;
};

export function StakeholderSection({
  postId,
  authorId,
  locale,
  returnTo,
  initialLinks,
}: {
  postId: string;
  authorId: string;
  locale: string;
  returnTo: string;
  initialLinks: LinkedStakeholder[];
}) {
  const t = useTranslations('stakeholderSection');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [links, setLinks] = useState<LinkedStakeholder[]>(initialLinks);
  const [showPicker, setShowPicker] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<
    Array<{ id: string; slug: string; name: string; role: string; verified: boolean }>
  >([]);
  const [selected, setSelected] = useState<{ id: string; name: string; role: string } | null>(null);
  const [relevance, setRelevance] = useState<'owner' | 'notified' | 'follower'>('notified');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (showPicker) searchRef.current?.focus();
  }, [showPicker]);

  // Viewer identity resolves client-side so the host problem page stays static.
  useEffect(() => {
    let cancelled = false;
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (!cancelled) setCurrentUserId(data.user?.id ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const isPostAuthor = currentUserId !== null && currentUserId === authorId;

  // role values come from the DB — fall back to the raw value for any
  // role the catalog doesn't carry.
  const roleLabel = (role: string) => {
    try {
      return t(`role.${role}`);
    } catch {
      return role;
    }
  };

  function handleQueryChange(val: string) {
    setQuery(val);
    setSelected(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      startTransition(async () => {
        const res = await searchStakeholders(val);
        setResults(res);
      });
    }, 300);
  }

  function handleNotify(stakeholderId: string) {
    startTransition(async () => {
      const res = await notifyStakeholder({ post_id: postId, stakeholder_id: stakeholderId });
      if (res.ok) {
        setFeedback(t('notificationRecorded'));
        setTimeout(() => setFeedback(null), 4000);
        setLinks((prev) =>
          prev.map((l) =>
            l.stakeholder_id === stakeholderId
              ? { ...l, notified_at: new Date().toISOString() }
              : l,
          ),
        );
      }
    });
  }

  function handleUnlink(stakeholderId: string, rel: 'owner' | 'notified' | 'follower') {
    startTransition(async () => {
      const res = await unlinkStakeholder({
        post_id: postId,
        stakeholder_id: stakeholderId,
        relevance: rel,
      });
      if (res.ok)
        setLinks((prev) =>
          prev.filter((l) => !(l.stakeholder_id === stakeholderId && l.relevance === rel)),
        );
    });
  }

  function handleLink() {
    if (!selected) return;
    startTransition(async () => {
      const res = await linkStakeholder({
        post_id: postId,
        stakeholder_id: selected.id,
        relevance,
      });
      if (!res.ok) {
        setFeedback(res.error);
        setTimeout(() => setFeedback(null), 4000);
        return;
      }
      setLinks((prev) => [
        ...prev,
        {
          stakeholder_id: selected.id,
          name: selected.name,
          slug: '',
          role: selected.role,
          verified: false,
          relevance,
          notified_at: null,
          added_by: currentUserId ?? '',
        },
      ]);
      setQuery('');
      setResults([]);
      setSelected(null);
      setShowPicker(false);
    });
  }

  const grouped = RELEVANCE_ORDER.map((rel) => ({
    rel,
    items: links.filter((l) => l.relevance === rel),
  })).filter((g) => g.items.length > 0);

  const canAdd = !!currentUserId;
  const canOwner = isPostAuthor;
  const isEmpty = grouped.length === 0;

  return (
    <section className="mt-10" aria-label={t('title')}>
      <SectionHeader
        title={<HelpAnchor slug="stakeholder">{t('title')}</HelpAnchor>}
        action={
          !isEmpty && canAdd ? (
            <button
              onClick={() => setShowPicker((v) => !v)}
              className="border-border hover:bg-surface-sunken text-ink rounded-full border px-3 py-1.5 text-xs font-medium"
            >
              {showPicker ? t('cancel') : t('add')}
            </button>
          ) : !isEmpty && !canAdd ? (
            <Link href="/login" className="text-ink-muted hover:text-ink text-xs">
              {t('signInToAdd')}
            </Link>
          ) : null
        }
      />

      {/* Chips grouped by relevance */}
      {isEmpty ? (
        canAdd ? (
          <EmptyStateCoach
            message={t('empty')}
            ctaLabel={t('emptyCta')}
            onCtaClick={() => setShowPicker(true)}
            ctaVariant="outline"
          />
        ) : (
          <EmptyStateCoach
            message={t('empty')}
            ctaLabel={t('emptyCtaAnon')}
            ctaHref={`/${locale}/login?next=${encodeURIComponent(returnTo)}`}
            ctaVariant="outline"
          />
        )
      ) : (
        <div className="space-y-3">
          {grouped.map(({ rel, items }) => (
            <div key={rel}>
              <p className="text-ink-muted text-meta mb-1.5 font-medium">{t(`relevance.${rel}`)}</p>
              <div className="flex flex-wrap gap-2">
                {items.map((l) => (
                  <div
                    key={`${l.stakeholder_id}-${l.relevance}`}
                    className="border-border bg-surface flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm"
                  >
                    <span className="text-ink font-medium">{l.name}</span>
                    <span className="text-ink-muted text-xs">{roleLabel(l.role)}</span>
                    {l.verified && (
                      <span className="text-success text-xs" title={t('verified')}>
                        ✓
                      </span>
                    )}
                    {/* Notify button (owner/notified only) */}
                    {currentUserId && rel !== 'follower' && (
                      <button
                        onClick={() => handleNotify(l.stakeholder_id)}
                        disabled={isPending || !!l.notified_at}
                        className={[
                          'ml-1 rounded-full px-2 py-0.5 text-xs font-medium transition-colors',
                          l.notified_at
                            ? 'bg-success/10 text-success'
                            : 'hover:bg-brand-50 hover:text-brand-700 bg-surface-sunken text-ink-muted',
                        ].join(' ')}
                        title={
                          l.notified_at
                            ? t('notifiedOn', {
                                date: new Date(l.notified_at).toLocaleDateString('en-IN'),
                              })
                            : t('recordNotification')
                        }
                      >
                        {l.notified_at ? t('notified') : t('notify')}
                      </button>
                    )}
                    {/* Unlink (own row or post author) */}
                    {currentUserId && (l.added_by === currentUserId || isPostAuthor) && (
                      <button
                        onClick={() => handleUnlink(l.stakeholder_id, l.relevance)}
                        disabled={isPending}
                        className="text-ink-muted hover:text-danger ml-0.5 text-xs"
                        title={t('remove')}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Picker */}
      {showPicker && canAdd && (
        <div className="border-border mt-4 rounded-2xl border p-4">
          <p className="text-ink mb-3 text-sm font-medium">{t('searchTitle')}</p>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="border-border bg-surface-sunken focus:bg-surface focus:ring-ring w-full rounded-lg border px-4 py-2 text-sm outline-none focus:ring-2"
          />
          {/* Results */}
          {results.length > 0 && !selected && (
            <ul className="border-border mt-2 overflow-hidden rounded-lg border">
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => {
                      setSelected({ id: r.id, name: r.name, role: r.role });
                      setQuery(r.name);
                      setResults([]);
                    }}
                    className="hover:bg-surface-sunken flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm"
                  >
                    <span className="text-ink font-medium">{r.name}</span>
                    <span className="text-ink-muted text-xs">{roleLabel(r.role)}</span>
                    {r.verified && (
                      <span className="text-success ml-auto text-xs">✓ {t('verified')}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {query.length >= 2 && results.length === 0 && !selected && (
            <p className="text-ink-muted mt-2 text-xs">
              {t('noMatches')}{' '}
              <Link
                href="/stakeholders/new"
                className="text-brand-700 underline hover:no-underline"
              >
                {t('createNew')}
              </Link>
            </p>
          )}

          {/* Relevance selector + link button */}
          {selected && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-ink text-sm font-medium">{selected.name}</span>
              <select
                value={relevance}
                onChange={(e) => setRelevance(e.target.value as typeof relevance)}
                className="border-border bg-surface rounded-lg border px-3 py-1.5 text-sm"
              >
                {canOwner && <option value="owner">{t('relevanceOption.owner')}</option>}
                <option value="notified">{t('relevanceOption.notified')}</option>
                <option value="follower">{t('relevanceOption.follower')}</option>
              </select>
              <button
                onClick={handleLink}
                disabled={isPending}
                className="border-border text-ink hover:bg-surface-sunken rounded-full border px-4 py-1.5 text-sm font-medium disabled:opacity-50"
              >
                {isPending ? t('linking') : t('link')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Feedback toast */}
      {feedback && (
        <p className="bg-surface-sunken text-ink-muted mt-3 rounded-lg px-4 py-2 text-sm">
          {feedback}
        </p>
      )}
    </section>
  );
}
