'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export type JoinResult = { ok: true } | { ok: false; error: string };

export async function joinLocalCircle(circleId: string, circleSlug: string): Promise<JoinResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to join a circle.' };

  const currentYear = new Date().getFullYear();

  // Idempotency — no-op if already a member this year
  const { data: existing } = await supabase
    .from('local_circle_members')
    .select('profile_id')
    .eq('circle_id', circleId)
    .eq('profile_id', user.id)
    .eq('membership_year', currentYear)
    .maybeSingle();

  if (existing) return { ok: false, error: 'You are already a member of this circle.' };

  const { error } = await supabase.from('local_circle_members').insert({
    circle_id: circleId,
    profile_id: user.id,
    role: 'member',
    membership_year: currentYear,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/[locale]/local-circles/${circleSlug}`, 'page');
  return { ok: true };
}
