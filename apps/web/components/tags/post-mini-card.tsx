import { ThumbsUp, ShieldCheck, MapPin } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { ScopedPost } from '@/lib/tags/posts-by-scope';

function truncate(text: string | null, max: number): string {
  if (!text) return '';
  if (text.length <= max) return text;
  return text.slice(0, max).trimEnd() + '…';
}

function relativeTime(iso: string, locale: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffMs = Math.max(0, now - then);
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const rtf = new Intl.RelativeTimeFormat('en-IN', {
    numeric: 'auto',
  });
  if (days < 1) {
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    return rtf.format(-hours, 'hour');
  }
  if (days < 30) return rtf.format(-days, 'day');
  const months = Math.floor(days / 30);
  return rtf.format(-months, 'month');
}

export function PostMiniCard({ post, locale }: { post: ScopedPost; locale: string }) {
  return (
    <article className="flex h-full flex-col rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50/30">
      <Link
        href={`/problems/${post.slug}`}
        className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
      >
        <h3 className="mb-1 line-clamp-2 text-base font-semibold text-gray-900 group-hover:text-emerald-800">
          {post.title ?? post.slug}
        </h3>
        <p className="mb-3 line-clamp-2 text-sm text-gray-600">{truncate(post.body, 140)}</p>
      </Link>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
        {post.locality_name && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {post.locality_name}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <ThumbsUp className="h-3 w-3" aria-hidden="true" />
          {post.like_count}
        </span>
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          {post.verify_count}
        </span>
        <span className="ml-auto text-gray-400">{relativeTime(post.created_at, locale)}</span>
      </div>
    </article>
  );
}
