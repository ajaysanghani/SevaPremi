'use client';

import { useState, useTransition } from 'react';
import { MessageSquare, Reply, LogIn } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { addMissionComment } from '../actions';

export type CommentRow = {
  id: string;
  author_id: string;
  body_md: string;
  parent_comment_id: string | null;
  moderation_state: string;
  created_at: string;
};

type CommentWithReplies = CommentRow & { replies: CommentRow[] };

type Props = {
  missionId: string;
  missionSlug: string;
  locale: string;
  userId: string | null;
  commentCount: number;
  comments: CommentRow[];
};

function buildThread(flat: CommentRow[]): CommentWithReplies[] {
  const top = flat.filter((c) => !c.parent_comment_id);
  return top.map((c) => ({
    ...c,
    replies: flat.filter((r) => r.parent_comment_id === c.id),
  }));
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function CommentSection({
  missionId,
  missionSlug,
  locale,
  userId,
  commentCount: initialCount,
  comments: rawComments,
}: Props) {
  const [thread, setThread] = useState<CommentWithReplies[]>(() => buildThread(rawComments));
  const [count, setCount] = useState(initialCount);
  const [body, setBody] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handlePost() {
    const trimmed = body.trim();
    if (!trimmed || !userId) return;
    const snapshot = thread;
    const optimistic: CommentWithReplies = {
      id: `opt-${Date.now()}`,
      author_id: userId,
      body_md: trimmed,
      parent_comment_id: null,
      moderation_state: 'visible',
      created_at: new Date().toISOString(),
      replies: [],
    };
    setThread((t) => [...t, optimistic]);
    setCount((c) => c + 1);
    setBody('');
    setError(null);
    startTransition(async () => {
      const result = await addMissionComment(missionId, missionSlug, { bodyMd: trimmed });
      if (!result.ok) {
        setThread(snapshot);
        setCount((c) => c - 1);
        setError(result.error);
      }
    });
  }

  function handleReply(parentId: string) {
    const trimmed = replyBody.trim();
    if (!trimmed || !userId) return;
    const snapshot = thread;
    const optimisticReply: CommentRow = {
      id: `opt-reply-${Date.now()}`,
      author_id: userId,
      body_md: trimmed,
      parent_comment_id: parentId,
      moderation_state: 'visible',
      created_at: new Date().toISOString(),
    };
    setThread((t) =>
      t.map((c) => (c.id === parentId ? { ...c, replies: [...c.replies, optimisticReply] } : c)),
    );
    setCount((c) => c + 1);
    setReplyingTo(null);
    setReplyBody('');
    setError(null);
    startTransition(async () => {
      const result = await addMissionComment(missionId, missionSlug, {
        bodyMd: trimmed,
        parentCommentId: parentId,
      });
      if (!result.ok) {
        setThread(snapshot);
        setCount((c) => c - 1);
        setError(result.error);
      }
    });
  }

  return (
    <section
      aria-labelledby="comments-heading"
      className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
    >
      <div className="flex items-center gap-2">
        <MessageSquare size={14} aria-hidden="true" className="text-[rgb(var(--brand-600))]" />
        <h2
          id="comments-heading"
          className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]"
        >
          Comments {count > 0 && `(${count})`}
        </h2>
      </div>

      {/* ── Post form ── */}
      <div className="mt-4">
        {userId ? (
          <div className="space-y-2">
            <label htmlFor="mission-comment-body" className="sr-only">
              Write a comment
            </label>
            <textarea
              id="mission-comment-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share a thought on this mission…"
              rows={3}
              maxLength={5000}
              className="w-full resize-y rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm placeholder:text-[rgb(var(--muted-foreground))] focus:border-[rgb(var(--brand-400))] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--brand-400))]"
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handlePost}
                disabled={isPending || !body.trim()}
                className="inline-flex min-h-[36px] items-center rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
              >
                Post comment
              </button>
            </div>
          </div>
        ) : (
          <Link
            href={`/login?next=/${locale}/missions/${missionSlug}` as never}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
          >
            <LogIn size={14} aria-hidden="true" />
            Sign in to comment
          </Link>
        )}
      </div>

      {/* ── Thread ── */}
      {thread.length === 0 ? (
        <p className="mt-4 text-sm text-[rgb(var(--muted-foreground))]">
          No comments yet. Be the first to share a thought.
        </p>
      ) : (
        <ul className="mt-4 space-y-4" aria-label="Comments">
          {thread.map((comment) => (
            <li key={comment.id}>
              {/* Top-level comment */}
              <article className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-4 py-3">
                <p className="text-sm leading-relaxed">{comment.body_md}</p>
                <footer className="mt-2 flex items-center gap-3 text-xs text-[rgb(var(--muted-foreground))]">
                  <time dateTime={comment.created_at}>{formatDate(comment.created_at)}</time>
                  {userId &&
                    comment.moderation_state === 'visible' &&
                    !comment.id.startsWith('opt-') && (
                      <button
                        type="button"
                        onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                        className="inline-flex items-center gap-1 hover:text-[rgb(var(--foreground))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                      >
                        <Reply size={11} aria-hidden="true" />
                        Reply
                      </button>
                    )}
                </footer>
              </article>

              {/* Reply form */}
              {replyingTo === comment.id && (
                <div className="ml-6 mt-2 space-y-2">
                  <label htmlFor={`reply-${comment.id}`} className="sr-only">
                    Write a reply
                  </label>
                  <textarea
                    id={`reply-${comment.id}`}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write a reply…"
                    rows={2}
                    maxLength={5000}
                    className="w-full resize-y rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] px-3 py-2 text-sm placeholder:text-[rgb(var(--muted-foreground))] focus:border-[rgb(var(--brand-400))] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--brand-400))]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleReply(comment.id)}
                      disabled={isPending || !replyBody.trim()}
                      className="inline-flex min-h-[32px] items-center rounded-md bg-[rgb(var(--brand-600))] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[rgb(var(--brand-700))] disabled:opacity-50"
                    >
                      Post reply
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      className="inline-flex min-h-[32px] items-center rounded-md border border-[rgb(var(--border))] px-3 py-1.5 text-xs hover:bg-[rgb(var(--muted))]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Replies (1 level) */}
              {comment.replies.length > 0 && (
                <ul className="ml-6 mt-2 space-y-2" aria-label="Replies">
                  {comment.replies.map((reply) => (
                    <li key={reply.id}>
                      <article className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-2.5">
                        <p className="text-sm leading-relaxed">{reply.body_md}</p>
                        <footer className="mt-1.5 text-xs text-[rgb(var(--muted-foreground))]">
                          <time dateTime={reply.created_at}>{formatDate(reply.created_at)}</time>
                        </footer>
                      </article>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
