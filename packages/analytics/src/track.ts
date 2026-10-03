export type BaseEventProps = {
  locale: string;
  entity_type: string;
  entity_id: string;
  stage: string;
  viewer_personas: string[];
};

type EventShape =
  | { event: 'welcome_step_completed'; step: number; stepName: string }
  | { event: 'persona_selected'; personas: string[] }
  | { event: 'tour_completed' }
  | { event: 'help_article_viewed'; slug: string }
  | { event: string; [key: string]: unknown };

export type TrackEvent = BaseEventProps & EventShape;

// Server-side track — call from Server Actions.
// No-op until NEXT_PUBLIC_POSTHOG_KEY is set in Vercel env.
export async function track(payload: TrackEvent): Promise<void> {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';
  if (!key) return;

  try {
    await fetch(`${host}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: key,
        event: payload.event,
        properties: payload,
        timestamp: new Date().toISOString(),
      }),
    });
  } catch {
    // Never let analytics errors surface to users
  }
}
