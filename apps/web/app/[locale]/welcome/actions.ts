'use server';

import { revalidatePath } from 'next/cache';
import { getLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { welcomeProfileInput } from '@sevapremi/validators';
import { track } from '@sevapremi/analytics';

export type WelcomeResult = { ok: true } | { ok: false; error: string; field?: string };

export async function saveWelcomeProfile(input: unknown): Promise<WelcomeResult> {
  const parsed = welcomeProfileInput.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authErr,
  } = await supabase.auth.getUser();
  if (authErr || !user) return { ok: false, error: 'Sign in required.' };

  // Personas come from the onboarding intent picker. Fall back to any existing
  // value, then to the ['sevapremi'] base, so an early/empty save still works.
  const { data: existing } = await supabase
    .from('profiles')
    .select('personas')
    .eq('id', user.id)
    .single();
  const picked = parsed.data.personas;
  const personas =
    picked && picked.length > 0
      ? Array.from(new Set<string>([...picked, 'sevapremi']))
      : Array.isArray(existing?.personas) && (existing.personas as string[]).length > 0
        ? (existing.personas as string[])
        : ['sevapremi'];
  const defaultPersona =
    parsed.data.defaultPersona && personas.includes(parsed.data.defaultPersona)
      ? parsed.data.defaultPersona
      : (personas[0] ?? 'sevapremi');

  const { error: updateErr } = await supabase
    .from('profiles')
    .update({
      personas,
      default_persona: defaultPersona,
      primary_locality_id: parsed.data.primaryLocalityId ?? null,
      tour_completed_at: parsed.data.tourCompletedAt ?? null,
    })
    .eq('id', user.id);

  if (updateErr) return { ok: false, error: 'Could not save your profile. Please try again.' };

  // Save category + tag interests (upsert via user_follows)
  const interests: { entity_type: string; entity_id: string }[] = [
    ...(parsed.data.categoryIds ?? []).map((id) => ({ entity_type: 'category', entity_id: id })),
    ...(parsed.data.tagIds ?? []).map((id) => ({ entity_type: 'tag', entity_id: id })),
  ];
  if (interests.length > 0) {
    await supabase.from('user_follows').upsert(
      interests.map((i) => ({
        follower_id: user.id,
        entity_type: i.entity_type,
        entity_id: i.entity_id,
      })),
      { onConflict: 'follower_id,entity_type,entity_id', ignoreDuplicates: true },
    );
  }

  const locale = await getLocale();
  await track({
    locale,
    entity_type: 'profile',
    entity_id: user.id,
    stage: 'onboarding',
    viewer_personas: personas,
    event: 'onboarding_completed',
  });
  if (parsed.data.tourCompletedAt) {
    await track({
      locale,
      entity_type: 'profile',
      entity_id: user.id,
      stage: 'onboarding',
      viewer_personas: personas,
      event: 'tour_completed',
    });
  }

  revalidatePath('/', 'layout');
  return { ok: true };
}
