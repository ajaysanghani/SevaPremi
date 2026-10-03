// PostHog analytics wrapper.
// Wire NEXT_PUBLIC_POSTHOG_KEY + NEXT_PUBLIC_POSTHOG_HOST in Vercel env.
// Until then, events are no-ops so callers compile and run without PostHog credentials.

export { track, type TrackEvent } from './track';
export { PostHogProvider } from './posthog-provider';
export { useTrack } from './use-track';
