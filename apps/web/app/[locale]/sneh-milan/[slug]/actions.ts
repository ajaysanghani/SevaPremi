'use server';

import { revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { rsvpToEventSchema } from '@sevapremi/validators';
import { track } from '@sevapremi/analytics';

export type RsvpResult = { ok: true; rsvped: boolean } | { ok: false; error: string };

// Toggle: RSVP if not already, un-RSVP if already going. The DB enforces the
// real RLS: INSERT requires user_id = auth.uid() + a visible, scheduled
// event; DELETE requires user_id = auth.uid(). The Server Action just
// surfaces a uniform success/failure to the client and revalidates the
// `events-list` cache tag so the list + detail re-render with the new count.
export async function toggleRsvp(
  formData: { event_id: string },
  locale: string,
): Promise<RsvpResult> {
  const parsed = rsvpToEventSchema.safeParse(formData);
  if (!parsed.success) {
    const first = parsed.error.errors[0] ?? { message: 'invalid_input' };
    return { ok: false, error: first.message };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'auth_required' };

  const { event_id } = parsed.data;

  // Is the user already RSVP'd?
  const { data: existing } = await supabase
    .from('event_rsvps')
    .select('event_id')
    .eq('event_id', event_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('event_rsvps')
      .delete()
      .eq('event_id', event_id)
      .eq('user_id', user.id);
    if (error) return { ok: false, error: error.message };

    await track({
      event: 'event_rsvp_cancelled',
      locale,
      entity_type: 'event',
      entity_id: event_id,
      stage: 'event',
      viewer_personas: [],
    });

    revalidateTag('events-list');
    return { ok: true, rsvped: false };
  }

  const { error } = await supabase.from('event_rsvps').insert({ event_id, user_id: user.id });
  if (error) return { ok: false, error: error.message };

  await track({
    event: 'event_rsvp_created',
    locale,
    entity_type: 'event',
    entity_id: event_id,
    stage: 'event',
    viewer_personas: [],
  });

  revalidateTag('events-list');
  return { ok: true, rsvped: true };
}
