import { createAdminClient, createPublicClient } from '@/lib/supabase/server';

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

/**
 * 90-day stall detector. Called server-side on mission detail page load.
 * Checks whether the mission has had any stage_transition in the last 90 days
 * (or, if no transitions exist, whether created_at is > 90 days ago).
 * If stalled and no pending retrospective_prompt exists, inserts one into
 * ai_suggestions for the editorial team to action.
 *
 * Idempotent: checks for an existing pending row before inserting.
 * Uses the service-role client so that RLS on ai_suggestions is bypassed
 * (hard rule 3: AI writes land in ai_suggestions; agent has no domain INSERT).
 */
export async function checkMissionStall(
  missionId: string,
  missionCreatedAt: string,
): Promise<void> {
  const supabase = createPublicClient();
  const now = Date.now();

  // Newest stage_transition for this mission
  const { data: transitions } = await supabase
    .from('stage_transitions')
    .select('occurred_at')
    .eq('entity_type', 'mission')
    .eq('entity_id', missionId)
    .order('occurred_at', { ascending: false })
    .limit(1);

  const latestRow = (transitions ?? [])[0] as { occurred_at: string } | undefined;
  const latestMs = latestRow ? new Date(latestRow.occurred_at).getTime() : null;
  const createdMs = new Date(missionCreatedAt).getTime();

  const anchorMs = latestMs ?? createdMs;
  const isStalled = now - anchorMs > NINETY_DAYS_MS;
  if (!isStalled) return;

  // Check for an existing pending retrospective_prompt (idempotency guard)
  const admin = await createAdminClient();
  const { data: existing } = await admin
    .from('ai_suggestions')
    .select('id')
    .eq('kind', 'retrospective_prompt')
    .eq('entity_type', 'mission')
    .eq('entity_id', missionId)
    .eq('status', 'pending')
    .limit(1);

  if ((existing ?? []).length > 0) return;

  await admin.from('ai_suggestions').insert({
    kind: 'retrospective_prompt',
    entity_type: 'mission',
    entity_id: missionId,
    status: 'pending',
    proposed_data: JSON.stringify({
      reason: 'no_stage_transition_90d',
      last_transition_at: latestRow?.occurred_at ?? null,
      mission_created_at: missionCreatedAt,
      days_since_activity: Math.floor((now - anchorMs) / (24 * 60 * 60 * 1000)),
    }),
  });
}
