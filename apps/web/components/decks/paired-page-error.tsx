'use client';

import { buttonVariants } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import type { PageLanguage } from '@/lib/page-language';

type PairedPageErrorProps = {
  lang: PageLanguage;
  message: string;
  retryLabel: string;
  homeLabel: string;
  reset: () => void;
};

/** Error boundary body for the deck + pledge pages, in the page's own language. */
export function PairedPageError({
  lang,
  message,
  retryLabel,
  homeLabel,
  reset,
}: PairedPageErrorProps) {
  return (
    <div
      lang={lang}
      className="bg-surface-sunken text-ink flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center"
    >
      <p role="alert" className="text-ink-muted">
        {message}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className={buttonVariants({ variant: 'solid', tone: 'indigo' })}
        >
          {retryLabel}
        </button>
        <Link href="/" className={buttonVariants({ variant: 'outline', tone: 'indigo' })}>
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}
