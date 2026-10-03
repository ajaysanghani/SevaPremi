'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';

type HubSearchBoxProps = {
  /** Current q value from searchParams — syncs controlled input on navigation. */
  initialQ?: string;
  placeholder?: string;
};

export function HubSearchBox({
  initialQ = '',
  placeholder = 'Search in this hub…',
}: HubSearchBoxProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialQ);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync if parent navigation changes the URL (e.g. browser back)
  useEffect(() => {
    setValue(initialQ);
  }, [initialQ]);

  const pushQ = useCallback(
    (q: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (q.length >= 2) {
        params.set('q', q);
      } else {
        params.delete('q');
      }
      const qs = params.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setValue(q);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => pushQ(q), 300);
  };

  const handleClear = () => {
    setValue('');
    if (timerRef.current) clearTimeout(timerRef.current);
    pushQ('');
  };

  // Flush on unmount to avoid stale timer
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className="relative w-full max-w-sm">
      <label htmlFor="hub-search" className="sr-only">
        {placeholder}
      </label>
      <div className="relative flex items-center">
        <Search
          size={14}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 shrink-0 text-[rgb(var(--muted-foreground))]"
        />
        <input
          id="hub-search"
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          aria-label={placeholder}
          className="min-h-[44px] w-full rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--background))] py-2 pl-9 pr-9 text-sm text-[rgb(var(--foreground))] placeholder:text-[rgb(var(--muted-foreground))] focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-2 flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full text-[rgb(var(--muted-foreground))] transition hover:text-[rgb(var(--foreground))]"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
