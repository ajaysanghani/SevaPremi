'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { Search } from 'lucide-react';

export function MarketplaceSearchBox({
  locale,
  initialQuery = '',
}: {
  locale: string;
  initialQuery?: string;
}) {
  const [q, setQ] = useState(initialQuery);
  const router = useRouter();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    if (trimmed.length < 2) return;
    // next-intl router adds the locale prefix as needed.
    router.push(`/solution-marketplace/search?q=${encodeURIComponent(trimmed)}` as never);
  }

  return (
    <form role="search" onSubmit={onSubmit} className="relative max-w-xl">
      <label htmlFor="marketplace-search" className="sr-only">
        Search the Solution Marketplace
      </label>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
        aria-hidden="true"
      />
      <input
        id="marketplace-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search blueprints, experts, innovators…"
        className="min-h-[52px] w-full rounded-full border border-gray-200 bg-white py-2.5 pl-10 pr-28 text-sm shadow-sm focus:border-[rgb(var(--brand-500))] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--brand-500))]"
      />
      <button
        type="submit"
        className="absolute right-1.5 top-1/2 inline-flex min-h-[44px] -translate-y-1/2 items-center rounded-full bg-[rgb(var(--brand-600))] px-4 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
      >
        Search
      </button>
    </form>
  );
}
