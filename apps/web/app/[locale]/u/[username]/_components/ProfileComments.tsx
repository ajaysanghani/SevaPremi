'use client';

import { useState, useTransition } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { addComment, deleteComment } from '../actions';

export type ProfileComment = {
  id: string;
  body: string;
  authorName: string;
  authorId: string;
  dateLabel: string;
  createdAtIso: string;
};

// Mirrors the comments_update RLS policy: authors may delete within 15 minutes.
const DELETE_WINDOW_MS = 15 * 60_000;

type Props = {
  profileId: string;
  currentUserId: string | null;
  comments: ProfileComment[];
  /** Name of the profile owner — used in the coached empty state. */
  ownerName: string;
};

export function ProfileComments({ profileId, currentUserId, comments, ownerName }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  function handleAdd() {
    if (!body.trim()) return;
    startTransition(async () => {
      setError(null);
      const res = await addComment(profileId, { body });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setBody('');
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      setError(null);
      const res = await deleteComment(id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="comments-heading" className="space-y-4">
      <h2 id="comments-heading">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="comments-panel"
          className="text-ink-muted flex min-h-[44px] w-full items-center justify-between gap-2 text-sm font-semibold"
        >
          <span>
            Comments
            {comments.length > 0 && (
              <span className="text-ink-muted ml-1.5">({comments.length})</span>
            )}
          </span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </h2>

      {open && (
        <div id="comments-panel" className="space-y-4">
          {/* Add comment */}
          <div className="space-y-2">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="Leave a comment…"
              aria-label="Write a comment"
              className="border-border bg-surface text-ink focus-visible:outline-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAdd}
                disabled={isPending || !body.trim()}
                className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? 'Posting…' : 'Post comment'}
              </button>
              {error && (
                <span role="alert" className="text-sm text-red-700">
                  {error}
                </span>
              )}
            </div>
          </div>

          {/* List */}
          {comments.length === 0 ? (
            <p className="text-ink-muted text-sm">Met {ownerName} at a Milan? Leave a note.</p>
          ) : (
            <ul className="space-y-3">
              {comments.map((c) => (
                <li
                  key={c.id}
                  className="border-border bg-surface-raised rounded-2xl border px-4 py-3"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-ink text-sm font-medium">{c.authorName}</p>
                    <span className="text-ink-muted text-xs">{c.dateLabel}</span>
                  </div>
                  <p className="text-ink mt-1 whitespace-pre-wrap text-sm">{c.body}</p>
                  {currentUserId === c.authorId &&
                    Date.now() - new Date(c.createdAtIso).getTime() < DELETE_WINDOW_MS && (
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        disabled={isPending}
                        title="Comments can be deleted within 15 minutes of posting"
                        className="text-ink-muted mt-2 inline-flex items-center gap-1 text-xs hover:text-red-700 disabled:opacity-50"
                      >
                        <Trash2 size={12} aria-hidden="true" /> Delete
                      </button>
                    )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
