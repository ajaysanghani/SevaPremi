'use server';

import { revalidatePath } from 'next/cache';
import { track } from '@sevapremi/analytics';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin, isSuperAdmin } from '@/lib/auth/roles';
import { profileFacetUpsertInput, FACET_PERSONA } from '@sevapremi/validators';

export type SaveFacetResult = { ok: true } | { ok: false; error: string };

// saveProfileFacet — upsert one (profile_id, facet_kind) row from the dashboard
// "Become an Expert / Showcase your Innovation" cards (P3.13 Slice 6). RLS gates
// owner OR editorial. `featured` is never written here (editorial-only; DB-guarded).
// When a facet flips to 'listed', the matching persona is set idempotently (owner
// path only — profiles UPDATE is owner-scoped). Non-owner (editorial) edits → audit_log.
export async function saveProfileFacet(
  targetProfileId: string,
  input: unknown,
  locale: string,
): Promise<SaveFacetResult> {
  const parsed = profileFacetUpsertInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in.' };

  const isOwner = targetProfileId === user.id;
  const editorial = isOwner
    ? false
    : (await isContentAdmin(supabase, user.id)) || (await isSuperAdmin(supabase, user.id));
  if (!isOwner && !editorial) {
    return { ok: false, error: 'You can only edit your own profile.' };
  }

  const { error: upsertErr } = await supabase.from('profile_facets').upsert(
    {
      profile_id: targetProfileId,
      facet_kind: data.facet_kind,
      status: data.status,
      headline: data.headline ?? null,
      summary_md: data.summary_md ?? null,
      tags: data.tags,
      links: data.links,
      data: data.data,
      created_by: user.id,
    },
    { onConflict: 'profile_id,facet_kind' },
  );
  if (upsertErr) {
    return { ok: false, error: 'Could not save your profile. Please try again.' };
  }

  // Keep the marketplace persona in lock-step with the facet's public visibility —
  // the facet is the source of truth for the expert/innovator personas. Listed →
  // ensure present; un-listed (draft/hidden) → remove. Owner-only: profiles UPDATE is
  // owner-scoped, so an editorial edit skips this (best-effort, non-fatal).
  // ('purpose' can never reach here — profileFacetUpsertInput is role-kinds only;
  // the purpose facet's single writer is u/[username]/purpose-actions.ts, ADR 018.)
  if (isOwner) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('personas')
      .eq('id', targetProfileId)
      .maybeSingle();
    const current = ((prof?.personas as string[] | null) ?? []) as string[];
    const personaKey = FACET_PERSONA[data.facet_kind];
    const has = current.includes(personaKey);
    const shouldHave = data.status === 'listed';
    if (shouldHave && !has) {
      await supabase
        .from('profiles')
        .update({ personas: [...current, personaKey] })
        .eq('id', targetProfileId);
    } else if (!shouldHave && has) {
      await supabase
        .from('profiles')
        .update({ personas: current.filter((p) => p !== personaKey) })
        .eq('id', targetProfileId);
    }
  }

  if (editorial) {
    // v2 audit_log: action='other' + metadata.event (profile_facet edits aren't an
    // enumerated action). Awaited — supabase-js builders only run on await/.then().
    const admin = await createAdminClient();
    const { error: auditErr } = await admin.from('audit_log').insert({
      entity_type: 'profile',
      entity_id: targetProfileId,
      action: 'other',
      actor_id: user.id,
      metadata: JSON.stringify({
        event: 'profile_facet_edited_by_editorial',
        facet_kind: data.facet_kind,
        status: data.status,
      }),
    });
    if (auditErr) {
      console.error('audit_log insert failed for editorial facet edit', auditErr);
    }
  }

  if (data.status === 'listed') {
    void track({
      event: data.facet_kind === 'expert' ? 'become_expert' : 'become_innovator',
      locale,
      entity_type: 'profile',
      entity_id: targetProfileId,
      stage: 'solution_marketplace',
      viewer_personas: [],
    });
  }

  revalidatePath(`/${locale}/dashboard`, 'page');
  return { ok: true };
}
