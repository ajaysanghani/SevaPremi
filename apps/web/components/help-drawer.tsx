'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { X, BookOpen, ExternalLink } from 'lucide-react';
import { DialogPortal, useInertBackground } from './dialog-shell';
import { Link } from '@/i18n/routing';

type HelpArticleSummary = {
  slug: string;
  locale: string;
  title: string;
  summary_md: string;
  related_slugs: string[];
  video_url: string | null;
};

function useHelpSlug() {
  const searchParams = useSearchParams();
  return searchParams.get('help');
}

export function HelpDrawer() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const slug = useHelpSlug();
  const locale = pathname.split('/')[1] ?? 'en';

  const [article, setArticle] = useState<HelpArticleSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const loadedSlugRef = useRef<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setArticle(null);
      loadedSlugRef.current = null;
      return;
    }
    if (slug === loadedSlugRef.current) return;
    loadedSlugRef.current = slug;
    setLoading(true);
    fetch(`/api/help/${encodeURIComponent(slug)}?locale=${locale}`)
      .then((r) => (r.ok ? (r.json() as Promise<HelpArticleSummary>) : null))
      .then((data) => {
        setArticle(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug, locale]);

  function close() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('help');
    const qs = params.toString();
    router.push(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
  }

  function openRelated(relSlug: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('help', relSlug);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const isOpen = !!slug;

  useInertBackground(isOpen);

  return (
    <DialogPortal>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]"
          onClick={close}
          aria-hidden="true"
        />
      )}

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Help"
        inert={!isOpen}
        className={[
          'fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col bg-white shadow-2xl',
          'transition-transform duration-300 ease-in-out',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <BookOpen className="h-4 w-4 text-blue-600" />
            Help
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
            aria-label="Close help"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-5">
          {loading && (
            <div className="flex h-24 items-center justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            </div>
          )}

          {!loading && !article && slug && (
            <p className="text-sm text-gray-500">Article not found for &ldquo;{slug}&rdquo;.</p>
          )}

          {!loading && article && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-gray-900">{article.title}</h2>
              <p className="text-sm leading-relaxed text-gray-600">{article.summary_md}</p>

              {article.related_slugs && article.related_slugs.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                    Related terms
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {article.related_slugs.map((rs) => (
                      <button
                        key={rs}
                        type="button"
                        onClick={() => openRelated(rs)}
                        className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs text-blue-700 hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
                      >
                        {rs}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Link
                href={`/help/${article.slug}`}
                className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                onClick={close}
              >
                Read full article
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-4 py-3">
          <p className="text-xs text-gray-500">
            Don&apos;t see what you need?{' '}
            <Link
              href="/help/feature-requests"
              className="text-blue-600 hover:underline"
              onClick={close}
            >
              Request a feature
            </Link>
          </p>
        </div>
      </div>
    </DialogPortal>
  );
}
