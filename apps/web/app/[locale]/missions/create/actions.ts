'use server';

import { revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createMissionInput } from '@sevapremi/validators';
import { embedMission } from '@sevapremi/ai';

export type CreateMissionResult =
  | { ok: true; slug: string }
  | { ok: false; error: string; field?: string };

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 8);
  return base ? `${base}-${suffix}` : suffix;
}

export async function createMission(
  _prev: CreateMissionResult | null,
  formData: FormData,
): Promise<CreateMissionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in to propose a Mission.' };

  const parsed = createMissionInput.safeParse({
    name: formData.get('name'),
    descriptionMd: formData.get('description_md') || undefined,
    goalMd: formData.get('goal_md') || undefined,
    localityId: formData.get('locality_id') || undefined,
    scopeLayer: formData.get('scope_layer') || undefined,
    initiatorKind: formData.get('initiator_kind') || undefined,
    targetEndAt: formData.get('target_end_at') || undefined,
    visibility: (formData.get('visibility') as string) || 'public',
  });

  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }

  const {
    name,
    descriptionMd,
    goalMd,
    localityId,
    scopeLayer,
    initiatorKind,
    targetEndAt,
    visibility,
  } = parsed.data;

  const basePayload = {
    name,
    description_md: descriptionMd || null,
    goal_md: goalMd || null,
    locality_id: (localityId as string) || null,
    scope_layer: (scopeLayer as string) || null,
    initiator_kind: (initiatorKind as string) || null,
    target_end_at: (targetEndAt as string) || null,
    visibility,
    status: 'draft' as const,
    owner_profile_id: user.id,
    created_by: user.id,
  };

  let { data: mission, error } = await supabase
    .from('missions')
    .insert({ slug: slugify(name), ...basePayload })
    .select('id, slug')
    .single();

  // Retry once on slug collision
  if (error?.code === '23505') {
    const retry = await supabase
      .from('missions')
      .insert({ slug: slugify(name), ...basePayload })
      .select('id, slug')
      .single();
    mission = retry.data;
    error = retry.error;
  }

  if (error || !mission) {
    return { ok: false, error: 'Could not create the Mission. Please try again.' };
  }

  revalidateTag('missions-list');

  // Background-embed the new mission for "Similar missions" discovery.
  void embedMission(mission.id as string, name, descriptionMd ?? null, goalMd ?? null);

  return { ok: true, slug: mission.slug as string };
}
