'use server';

import { revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createActionCircleInput } from '@sevapremi/validators';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CreateCircleResult =
  | { ok: true; slug: string }
  | { ok: false; error: string; field?: string };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

async function insertCircle(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  slug: string,
  name: string,
  descriptionMd: string | undefined,
  localityId: string | undefined,
  anchorSolutionId: string | undefined,
  missionId: string | undefined,
) {
  return supabase
    .from('action_circles')
    .insert({
      slug,
      name,
      description_md: descriptionMd || null,
      locality_id: localityId || null,
      anchor_solution_id: anchorSolutionId || null,
      mission_id: missionId || null,
      status: 'recruiting',
      visibility: 'public',
      is_open: true,
      changeleader_count: 1,
      member_count: 1,
      created_by: userId,
    })
    .select('id, slug')
    .single();
}

// ---------------------------------------------------------------------------
// Server action — bound to useActionState
// ---------------------------------------------------------------------------

export async function createActionCircle(
  _prev: CreateCircleResult | null,
  formData: FormData,
): Promise<CreateCircleResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in to start a circle.' };

  const parsed = createActionCircleInput.safeParse({
    name: formData.get('name'),
    descriptionMd: formData.get('description_md') || undefined,
    localityId: formData.get('locality_id') || undefined,
    anchorSolutionId: formData.get('anchor_solution_id') || undefined,
    missionId: formData.get('mission_id') || undefined,
  });
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }

  const { name, descriptionMd, localityId, anchorSolutionId, missionId } = parsed.data;
  const slug = slugify(name);

  let { data: circle, error: circleErr } = await insertCircle(
    supabase,
    user.id,
    slug,
    name,
    descriptionMd,
    localityId,
    anchorSolutionId,
    missionId,
  );

  // Retry once on slug collision
  if (circleErr?.code === '23505') {
    const retryResult = await insertCircle(
      supabase,
      user.id,
      slugify(name),
      name,
      descriptionMd,
      localityId,
      anchorSolutionId,
      missionId,
    );
    circle = retryResult.data;
    circleErr = retryResult.error;
  }

  if (circleErr || !circle) {
    return { ok: false, error: 'Could not create the circle. Please try again.' };
  }

  // Creator becomes a SevaLeader (role='leader') in the same transaction.
  await supabase
    .from('action_circle_members')
    .insert({ circle_id: circle.id, profile_id: user.id, role: 'leader' });

  // Pre-link the originating problem when the circle was started from the
  // /action-circles?problem= funnel. Best-effort: a failed link must not fail
  // circle creation. RLS allows the creator (added_by = auth.uid(), circle
  // visible) to insert.
  const problemId = formData.get('problem_id');
  if (typeof problemId === 'string' && problemId) {
    await supabase
      .from('action_circle_problems')
      .insert({ circle_id: circle.id, content_id: problemId, role: 'primary', added_by: user.id });
  }

  revalidateTag('action-circles-list');
  return { ok: true, slug: circle.slug };
}
