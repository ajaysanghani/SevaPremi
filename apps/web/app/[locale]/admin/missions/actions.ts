'use server';

import { revalidateTag } from 'next/cache';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import {
  moveMissionStatusInput,
  linkCircleToMissionInput,
  attachSolutionBlueprintInput,
  detachSolutionBlueprintInput,
  reorderSolutionBlueprintInput,
  setPrimaryTemplateInput,
} from '@sevapremi/validators';
import { embedMission } from '@sevapremi/ai';

export type AdminActionResult = { ok: true } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function isMissionAdmin(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', userId)
    .is('revoked_at', null)
    .in('role', ['super_admin', 'content_admin', 'moderator'])
    .limit(1);
  return (data ?? []).length > 0;
}

// ---------------------------------------------------------------------------
// moveMissionStatus — write to missions + audit_log.
// RLS enforces owner/moderator gate at the DB level (missions_update policy).
// ---------------------------------------------------------------------------
export async function moveMissionStatus(input: unknown): Promise<AdminActionResult> {
  const parsed = moveMissionStatusInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { missionId, toStatus, reason } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage Missions.' };

  // Fetch current mission to validate transition and get fields for audit + embed.
  const { data: mission } = await supabase
    .from('missions')
    .select('id, slug, name, description_md, goal_md, status, owner_profile_id, created_by')
    .eq('id', missionId)
    .maybeSingle();

  if (!mission) return { ok: false, error: 'Mission not found.' };

  const isOwner = mission.owner_profile_id === user.id || mission.created_by === user.id;
  const isAdmin = await isMissionAdmin(supabase, user.id);

  if (!isOwner && !isAdmin) {
    return { ok: false, error: 'Only the Mission owner or a platform admin can change status.' };
  }

  const { error: updateErr } = await supabase
    .from('missions')
    .update({
      status: toStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', missionId);

  // RLS also enforces ownership — if neither owner nor moderator, the update is a no-op.
  if (updateErr) {
    return { ok: false, error: 'Could not update Mission status. Please try again.' };
  }

  const admin = await createAdminClient();
  // v2 audit_log schema: action + before/after/metadata (not event/payload_jsonb).
  // mission_status_moved is not enumerated — use 'other' with metadata.
  void admin.from('audit_log').insert({
    entity_type: 'mission',
    entity_id: missionId,
    action: 'other',
    actor_id: user.id,
    before: mission.status as string,
    after: toStatus,
    metadata: JSON.stringify({
      event: 'mission_status_moved',
      reason: reason ?? null,
      slug: mission.slug,
    }),
  });

  // Background-embed whenever a mission goes active so it appears in similarity search.
  if (toStatus === 'active') {
    void embedMission(
      missionId,
      mission.name as string,
      (mission.description_md as string | null) ?? null,
      (mission.goal_md as string | null) ?? null,
    );
  }

  revalidateTag('missions-list');
  revalidateTag(`mission-detail-${mission.slug as string}`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// linkCircleToMission — set action_circles.mission_id = missionId (or null to unlink).
// App-validated; no DB FK (frozen schema, see plan §3.1).
// ---------------------------------------------------------------------------
export async function linkCircleToMission(input: unknown): Promise<AdminActionResult> {
  const parsed = linkCircleToMissionInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { circleId, missionId } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to link circles.' };

  // Validate mission exists and caller owns it (or is admin).
  if (missionId) {
    const { data: mission } = await supabase
      .from('missions')
      .select('id, slug, owner_profile_id, created_by')
      .eq('id', missionId)
      .maybeSingle();

    if (!mission) return { ok: false, error: 'Mission not found.' };

    const isOwner = mission.owner_profile_id === user.id || mission.created_by === user.id;
    const isAdmin = await isMissionAdmin(supabase, user.id);
    if (!isOwner && !isAdmin) {
      return { ok: false, error: 'Only the Mission owner or a platform admin can link circles.' };
    }
  } else {
    // Unlink: caller must be owner of the circle OR an admin.
    const isAdmin = await isMissionAdmin(supabase, user.id);
    if (!isAdmin) {
      const { data: circle } = await supabase
        .from('action_circles')
        .select('created_by')
        .eq('id', circleId)
        .maybeSingle();
      if (circle?.created_by !== user.id) {
        return { ok: false, error: 'Only the circle owner or a platform admin can unlink.' };
      }
    }
  }

  const { error: updateErr } = await supabase
    .from('action_circles')
    .update({
      mission_id: missionId ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', circleId);

  if (updateErr) {
    return { ok: false, error: 'Could not update the circle. Please try again.' };
  }

  revalidateTag('missions-list');
  revalidateTag('action-circles-list');

  if (missionId) {
    const { data: m } = await supabase
      .from('missions')
      .select('slug')
      .eq('id', missionId)
      .maybeSingle();
    if (m?.slug) revalidateTag(`mission-detail-${m.slug as string}`);
  }

  return { ok: true };
}

// ---------------------------------------------------------------------------
// Slice 3: solution-template curation
// ---------------------------------------------------------------------------

async function getMissionOwnership(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  missionId: string,
): Promise<{ ok: true; slug: string } | { ok: false; error: string }> {
  const { data: mission } = await supabase
    .from('missions')
    .select('id, slug, owner_profile_id, created_by')
    .eq('id', missionId)
    .maybeSingle();

  if (!mission) return { ok: false, error: 'Mission not found.' };

  const isOwner = mission.owner_profile_id === userId || mission.created_by === userId;
  const isAdmin = await isMissionAdmin(supabase, userId);

  if (!isOwner && !isAdmin) {
    return { ok: false, error: 'Only the Mission owner or a platform admin can curate templates.' };
  }

  return { ok: true, slug: mission.slug as string };
}

// Attach a solution blueprint (by content slug) to a mission.
export async function attachSolutionBlueprint(input: unknown): Promise<AdminActionResult> {
  const parsed = attachSolutionBlueprintInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { missionId, contentSlug, role, position } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage templates.' };

  const ownership = await getMissionOwnership(supabase, user.id, missionId);
  if (!ownership.ok) return ownership;

  // Resolve content by slug (must be type='solution_blueprint')
  const { data: content } = await supabase
    .from('content')
    .select('id')
    .eq('slug', contentSlug)
    .eq('type', 'solution_blueprint')
    .maybeSingle();

  if (!content) {
    return {
      ok: false,
      error: `No solution blueprint found with slug "${contentSlug}". Check the slug and try again.`,
    };
  }

  const { error: insertErr } = await supabase.from('mission_solution_blueprints').insert({
    mission_id: missionId,
    content_id: content.id,
    role,
    position,
    added_by: user.id,
  });

  if (insertErr) {
    if (insertErr.code === '23505') {
      return { ok: false, error: 'This template is already attached to the Mission.' };
    }
    return { ok: false, error: 'Could not attach template. Please try again.' };
  }

  revalidateTag(`mission-detail-${ownership.slug}`);
  revalidateTag(`mission-edit-${missionId}`);
  return { ok: true };
}

// Remove a solution blueprint from a mission.
export async function detachSolutionBlueprint(input: unknown): Promise<AdminActionResult> {
  const parsed = detachSolutionBlueprintInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { missionId, contentId } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage templates.' };

  const ownership = await getMissionOwnership(supabase, user.id, missionId);
  if (!ownership.ok) return ownership;

  const { error: deleteErr } = await supabase
    .from('mission_solution_blueprints')
    .delete()
    .eq('mission_id', missionId)
    .eq('content_id', contentId);

  if (deleteErr) return { ok: false, error: 'Could not detach template. Please try again.' };

  // Clear primary if it was this template
  const { data: m } = await supabase
    .from('missions')
    .select('primary_solution_blueprint_id')
    .eq('id', missionId)
    .maybeSingle();

  if (m?.primary_solution_blueprint_id === contentId) {
    await supabase
      .from('missions')
      .update({ primary_solution_blueprint_id: null, updated_at: new Date().toISOString() })
      .eq('id', missionId);
  }

  revalidateTag(`mission-detail-${ownership.slug}`);
  revalidateTag(`mission-edit-${missionId}`);
  return { ok: true };
}

// Reorder a template by setting a new position integer.
// Requires the UPDATE policy added in migration 20260605000002.
export async function reorderSolutionBlueprint(input: unknown): Promise<AdminActionResult> {
  const parsed = reorderSolutionBlueprintInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { missionId, contentId, position } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage templates.' };

  const ownership = await getMissionOwnership(supabase, user.id, missionId);
  if (!ownership.ok) return ownership;

  const { error: updateErr } = await supabase
    .from('mission_solution_blueprints')
    .update({ position })
    .eq('mission_id', missionId)
    .eq('content_id', contentId);

  if (updateErr) return { ok: false, error: 'Could not reorder template. Please try again.' };

  revalidateTag(`mission-detail-${ownership.slug}`);
  revalidateTag(`mission-edit-${missionId}`);
  return { ok: true };
}

// Set (or clear) the primary_solution_blueprint_id on a mission.
export async function setPrimaryTemplate(input: unknown): Promise<AdminActionResult> {
  const parsed = setPrimaryTemplateInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { missionId, contentId } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage templates.' };

  const ownership = await getMissionOwnership(supabase, user.id, missionId);
  if (!ownership.ok) return ownership;

  // Use admin client for missions.update (RLS update policy checks owner)
  // — user client also works, but admin client avoids a second ownership re-check.
  const { error: updateErr } = await supabase
    .from('missions')
    .update({
      primary_solution_blueprint_id: contentId ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', missionId);

  if (updateErr) return { ok: false, error: 'Could not set primary template. Please try again.' };

  revalidateTag(`mission-detail-${ownership.slug}`);
  revalidateTag(`mission-edit-${missionId}`);
  return { ok: true };
}
