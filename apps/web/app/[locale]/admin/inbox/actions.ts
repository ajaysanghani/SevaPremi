'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { track } from '@sevapremi/analytics';
import { z } from 'zod';

const decisionSchema = z.object({
  suggestionId: z.string().uuid(),
  decision: z.enum(['accept', 'reject', 'escalate', 'need_info']),
  note: z.string().max(1000).optional(),
});

export type DecisionResult = { ok: true } | { ok: false; error: string };

export async function makeDecision(input: unknown): Promise<DecisionResult> {
  const parsed = decisionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid input.' };
  const { suggestionId, decision, note } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  // The page gate does not protect this action — server actions are
  // independently callable. Re-check editorial role here before touching the
  // RLS-bypassing admin client. isContentAdmin covers content_admin +
  // super_admin.
  if (!(await isContentAdmin(supabase, user.id)))
    return { ok: false, error: 'Editorial access required.' };

  const admin = await createAdminClient();

  const { data: suggestion } = await admin
    .from('ai_suggestions')
    .select('id, surface, kind, created_at, status')
    .eq('id', suggestionId)
    .single();

  if (!suggestion) return { ok: false, error: 'Suggestion not found.' };
  if (suggestion.status !== 'pending') return { ok: false, error: 'Already decided.' };

  const decidedAt = new Date().toISOString();
  const newStatus =
    decision === 'accept' ? 'accepted' : decision === 'reject' ? 'rejected' : 'pending';

  const [inboxResult, suggestionResult] = await Promise.all([
    admin.from('editorial_inbox').upsert(
      {
        ai_suggestion_id: suggestionId,
        assigned_to: user.id,
        assigned_at: decidedAt,
        decision,
        decision_note: note ?? null,
        decided_at: decidedAt,
        updated_at: decidedAt,
      },
      { onConflict: 'ai_suggestion_id,assigned_to', ignoreDuplicates: false },
    ),
    admin
      .from('ai_suggestions')
      .update({
        status: newStatus,
        decided_by: user.id,
        decided_at: decidedAt,
        decision_note: note ?? null,
      })
      .eq('id', suggestionId),
  ]);

  if (inboxResult.error || suggestionResult.error) {
    return { ok: false, error: 'Could not record decision. Please try again.' };
  }

  const latencyMinutes = Math.round(
    (Date.now() - new Date(suggestion.created_at).getTime()) / 60_000,
  );

  void track({
    event: 'editorial_inbox_decision',
    locale: 'en',
    entity_type: 'ai_suggestion',
    entity_id: suggestionId,
    stage: 'action',
    viewer_personas: [],
    surface: suggestion.surface,
    kind: suggestion.kind,
    decision,
    latency_minutes: latencyMinutes,
  });

  revalidatePath('/[locale]/admin/inbox', 'page');
  return { ok: true };
}
