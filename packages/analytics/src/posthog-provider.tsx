'use client';

import { PostHogProvider as PHProvider, usePostHog } from 'posthog-js/react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense, type ReactNode } from 'react';
import type { PostHog } from 'posthog-js';

function PageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ph = usePostHog();

  useEffect(() => {
    if (!pathname || !ph) return;
    let url = window.location.origin + pathname;
    const search = searchParams.toString();
    if (search) url += `?${search}`;
    ph.capture('$pageview', { $current_url: url });
  }, [pathname, searchParams, ph]);

  return null;
}

export function PostHogProvider({ children }: { children: ReactNode }) {
  // Lazy-load the ~50KB posthog-js SDK off the critical path — it's only needed
  // for analytics, never for first paint. The thin posthog-js/react wrapper stays
  // static (it just provides Context + hooks); the heavy SDK is the `client` we
  // inject once it has dynamically loaded. Children render immediately either way.
  const [client, setClient] = useState<PostHog | null>(null);

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key) return;
    let cancelled = false;
    void import('posthog-js').then(({ default: posthog }) => {
      if (cancelled) return;
      posthog.init(key, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
        person_profiles: 'identified_only',
        capture_pageview: false,
        capture_pageleave: true,
      });
      setClient(posthog);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!client) return <>{children}</>;

  return (
    <PHProvider client={client}>
      <Suspense fallback={null}>
        <PageView />
      </Suspense>
      {children}
    </PHProvider>
  );
}
