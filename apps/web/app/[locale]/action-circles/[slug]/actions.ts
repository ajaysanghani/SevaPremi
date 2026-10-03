'use server';

import { revalidatePath } from 'next/cache';
import { revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  createSubprojectInput,
  createMilestoneInput,
  createTaskInput,
  advanceStageInput,
  recordImpactInput,
  attachOrganizationInput,
  detachOrganizationInput,
} from '@sevapremi/validators';

export type ActionResult = { ok: true } | { ok: false; error: string };
export type JoinCircleResult = ActionResult;

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
async function getMembership(
  supabase: Awaited<ReturnType<typeof createClient>>,
  circleId: string,
  userId: string,
) {
  const { data } = await supabase
    .from('action_circle_members')
    .select('role')
    .eq('circle_id', circleId)
    .eq('profile_id', userId)
    .maybeSingle();
  return data ?? null;
}

// ---------------------------------------------------------------------------
// createSubproject
// ---------------------------------------------------------------------------
export async function createSubproject(circleId: string, input: unknown): Promise<ActionResult> {
  const parsed = createSubprojectInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { name, kind, goalMd } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to add subprojects.' };

  const membership = await getMembership(supabase, circleId, user.id);
  if (!membership) return { ok: false, error: 'Join the circle to add subprojects.' };

  const { error } = await supabase.from('subprojects').insert({
    circle_id: circleId,
    kind,
    name,
    goal_md: goalMd ?? null,
    budget_paise: parsed.data.budgetInr != null ? parsed.data.budgetInr * 100 : null,
    status: 'draft',
  });

  if (error) return { ok: false, error: 'Could not create subproject.' };

  revalidatePath(`/[locale]/action-circles/${circleId}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// createMilestone
// ---------------------------------------------------------------------------
export async function createMilestone(
  circleId: string,
  circleSlug: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = createMilestoneInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { title, targetDate, subprojectId, budgetInr } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to add milestones.' };

  const membership = await getMembership(supabase, circleId, user.id);
  if (!membership) return { ok: false, error: 'Join the circle to add milestones.' };

  const { error } = await supabase.from('milestones').insert({
    circle_id: circleId,
    title,
    target_date: targetDate || null,
    subproject_id: subprojectId || null,
    budget_paise: budgetInr != null ? budgetInr * 100 : null,
    status: 'pending',
    created_by: user.id,
  });

  if (error) return { ok: false, error: 'Could not create milestone.' };

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// createTask
// ---------------------------------------------------------------------------
export async function createTask(
  circleId: string,
  circleSlug: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = createTaskInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { title, kind, assigneeProfileId, dueOn, milestoneId, subprojectId, budgetInr } =
    parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to add tasks.' };

  const membership = await getMembership(supabase, circleId, user.id);
  if (!membership) return { ok: false, error: 'Join the circle to add tasks.' };

  const { error } = await supabase.from('tasks').insert({
    circle_id: circleId,
    title,
    kind,
    assignee_profile_id: assigneeProfileId || null,
    due_on: dueOn || null,
    milestone_id: milestoneId || null,
    subproject_id: subprojectId || null,
    budget_paise: budgetInr != null ? budgetInr * 100 : null,
    status: 'open',
    created_by: user.id,
  });

  if (error) return { ok: false, error: 'Could not create task.' };

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// completeTask
// ---------------------------------------------------------------------------
export async function completeTask(taskId: string, circleSlug: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to complete tasks.' };

  const { error } = await supabase
    .from('tasks')
    .update({ status: 'done', updated_at: new Date().toISOString() })
    .eq('id', taskId);

  if (error) return { ok: false, error: 'Could not complete task.' };

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// completeMilestone
// ---------------------------------------------------------------------------
export async function completeMilestone(
  milestoneId: string,
  circleSlug: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to complete milestones.' };

  const { error } = await supabase
    .from('milestones')
    .update({
      status: 'done',
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', milestoneId);

  if (error) return { ok: false, error: 'Could not complete milestone.' };

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// advanceStage — SevaLeader only; logs to stage_transitions + updates circle
// ---------------------------------------------------------------------------

const STAGE_TO_STATUS: Record<string, string> = {
  forming: 'recruiting',
  active: 'running',
  stalled: 'stalled',
  closed: 'completed',
};

export async function advanceStage(
  circleId: string,
  circleSlug: string,
  fromStage: string | null,
  input: unknown,
): Promise<ActionResult> {
  const parsed = advanceStageInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid stage.' };
  }
  const { toStage, reason } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to advance the stage.' };

  const membership = await getMembership(supabase, circleId, user.id);
  if (!membership || membership.role !== 'leader') {
    return { ok: false, error: 'Only SevaLeaders can advance the stage.' };
  }

  const { error: transitionErr } = await supabase.from('stage_transitions').insert({
    entity_type: 'action_circle',
    entity_id: circleId,
    from_stage: fromStage ?? null,
    to_stage: toStage,
    actor_id: user.id,
    reason: reason ?? null,
    occurred_at: new Date().toISOString(),
  });
  if (transitionErr) return { ok: false, error: 'Could not log transition.' };

  const { error: updateErr } = await supabase
    .from('action_circles')
    .update({
      current_stage: toStage,
      status: STAGE_TO_STATUS[toStage] ?? 'running',
      stage_entered_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', circleId);
  if (updateErr) return { ok: false, error: 'Could not update circle stage.' };

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  revalidateTag('action-circles-list');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// recordImpactMetric — circle members can record KPIs
// ---------------------------------------------------------------------------
export async function recordImpactMetric(
  circleId: string,
  circleSlug: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = recordImpactInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid metric.' };
  }
  const { metricName, value, unit } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to record impact.' };

  const membership = await getMembership(supabase, circleId, user.id);
  if (!membership) return { ok: false, error: 'Join the circle to record impact.' };

  const { error } = await supabase.from('impact_metrics').insert({
    entity_type: 'action_circle',
    entity_id: circleId,
    metric_name: metricName,
    value: String(value),
    unit: unit ?? null,
    recorded_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: 'Could not save metric.' };

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// attachOrganization — SevaLeader links an org/NGO to the circle. Multiple
// teams/NGOs can associate (each org × relation is one row). The leader check
// here is mirrored in RLS: entity_stakeholders writes for entity_type=
// 'action_circle' require is_circle_leader() (migration 20260618000002), so a
// direct API call by a non-leader is rejected at the DB too.
// ---------------------------------------------------------------------------
export async function attachOrganization(
  circleId: string,
  circleSlug: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = attachOrganizationInput.safeParse({
    circleId,
    stakeholderId: (input as { stakeholderId?: unknown })?.stakeholderId,
    relation: (input as { relation?: unknown })?.relation,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid organisation.' };
  }
  const { stakeholderId, relation } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to associate an organisation.' };

  const membership = await getMembership(supabase, circleId, user.id);
  if (!membership || membership.role !== 'leader') {
    return { ok: false, error: 'Only SevaLeaders can associate organisations.' };
  }

  const { error } = await supabase.from('entity_stakeholders').insert({
    entity_type: 'action_circle',
    entity_id: circleId,
    stakeholder_id: stakeholderId,
    relation,
    added_by: user.id,
  });

  // PK (entity_type, entity_id, stakeholder_id, relation) → dup is idempotent.
  if (error && error.code !== '23505') {
    return { ok: false, error: 'Could not associate the organisation.' };
  }

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// detachOrganization — SevaLeader removes an org association.
// ---------------------------------------------------------------------------
export async function detachOrganization(
  circleId: string,
  circleSlug: string,
  stakeholderId: string,
  relation: string,
): Promise<ActionResult> {
  const parsed = detachOrganizationInput.safeParse({ stakeholderId, relation });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid organisation.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to manage organisations.' };

  const membership = await getMembership(supabase, circleId, user.id);
  if (!membership || membership.role !== 'leader') {
    return { ok: false, error: 'Only SevaLeaders can manage organisations.' };
  }

  const { error } = await supabase
    .from('entity_stakeholders')
    .delete()
    .eq('entity_type', 'action_circle')
    .eq('entity_id', circleId)
    .eq('stakeholder_id', parsed.data.stakeholderId)
    .eq('relation', parsed.data.relation);

  if (error) return { ok: false, error: 'Could not remove the organisation.' };

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// joinActionCircle
// ---------------------------------------------------------------------------
export async function joinActionCircle(
  circleId: string,
  circleSlug: string,
): Promise<JoinCircleResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to join a circle.' };

  // Idempotency — no-op if already a member
  const { data: existing } = await supabase
    .from('action_circle_members')
    .select('role')
    .eq('circle_id', circleId)
    .eq('profile_id', user.id)
    .maybeSingle();
  if (existing) return { ok: false, error: 'You are already a member of this circle.' };

  const { error } = await supabase.from('action_circle_members').insert({
    circle_id: circleId,
    profile_id: user.id,
    role: 'contributor',
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/[locale]/action-circles/${circleSlug}`, 'page');
  revalidateTag('action-circles-list');
  return { ok: true };
}
