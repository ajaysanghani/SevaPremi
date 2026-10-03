'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { replicateMissionInput } from '@sevapremi/validators';

export type ReplicateResult =
  | { ok: true; slug: string }
  | { ok: false; error: string; field?: string };

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function buildSlug(sourceSlug: string, localitySlug: string | null): string {
  const suffix = localitySlug ? slugify(localitySlug) : Math.random().toString(36).slice(2, 8);
  const base = sourceSlug.slice(0, 50);
  return suffix ? `${base}-${suffix}` : `${base}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function replicateMission(
  sourceMissionId: string,
  _prev: ReplicateResult | null,
  formData: FormData,
): Promise<ReplicateResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in to replicate a Mission.' };

  // Gate: SevaLeader persona OR platform admin/moderator
  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase.from('profiles').select('personas').eq('id', user.id).single(),
    supabase
      .from('platform_roles')
      .select('role')
      .eq('user_id', user.id)
      .is('revoked_at', null)
      .in('role', ['super_admin', 'content_admin', 'moderator']),
  ]);

  const isLeader = ((profile?.personas as string[] | null) ?? []).includes('leader');
  const isAdmin = (roles ?? []).length > 0;
  if (!isLeader && !isAdmin) {
    return {
      ok: false,
      error: 'Only SevaLeaders or platform admins can replicate a Mission.',
    };
  }

  const parsed = replicateMissionInput.safeParse({
    name: formData.get('name'),
    localityId: formData.get('locality_id') || undefined,
    scopeLayer: formData.get('scope_layer') || undefined,
    descriptionMd: formData.get('description_md') || undefined,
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

  const { name, localityId, scopeLayer, descriptionMd, visibility } = parsed.data;

  // Fetch source mission + its solution blueprints
  const { data: source } = await supabase
    .from('missions')
    .select('id, slug, name, description_md, goal_md, initiator_kind, visibility')
    .eq('id', sourceMissionId)
    .maybeSingle();

  if (!source) return { ok: false, error: 'Source Mission not found.' };

  // Resolve locality slug for slug derivation
  let localitySlug: string | null = null;
  if (localityId) {
    const { data: loc } = await supabase
      .from('localities')
      .select('slug')
      .eq('id', localityId as string)
      .maybeSingle();
    localitySlug = (loc?.slug as string | null) ?? null;
  }

  const newSlug = buildSlug(source.slug as string, localitySlug);

  const newMissionPayload = {
    slug: newSlug,
    name,
    description_md: descriptionMd ?? (source.description_md as string | null) ?? null,
    goal_md: (source.goal_md as string | null) ?? null,
    locality_id: (localityId as string) || null,
    scope_layer: (scopeLayer as string) || null,
    initiator_kind: (source.initiator_kind as string | null) ?? null,
    visibility,
    status: 'draft' as const,
    replicated_from_mission_id: sourceMissionId,
    owner_profile_id: user.id,
    created_by: user.id,
  };

  let { data: newMission, error: insertErr } = await supabase
    .from('missions')
    .insert(newMissionPayload)
    .select('id, slug')
    .single();

  // Retry once on slug collision
  if (insertErr?.code === '23505') {
    const retry = await supabase
      .from('missions')
      .insert({
        ...newMissionPayload,
        slug: buildSlug(source.slug as string, localitySlug),
      })
      .select('id, slug')
      .single();
    newMission = retry.data;
    insertErr = retry.error;
  }

  if (insertErr || !newMission) {
    return { ok: false, error: 'Could not create the replicated Mission. Please try again.' };
  }

  const newMissionId = newMission.id as string;
  const newMissionSlug = newMission.slug as string;

  // Clone solution blueprints — ON CONFLICT DO NOTHING
  const { data: sourceTemplates } = await supabase
    .from('mission_solution_blueprints')
    .select('content_id, role, position')
    .eq('mission_id', sourceMissionId);

  if (sourceTemplates && sourceTemplates.length > 0) {
    const templateRows = sourceTemplates.map((t) => ({
      mission_id: newMissionId,
      content_id: t.content_id as string,
      role: t.role as string,
      position: t.position as number,
      added_by: user.id,
    }));
    await supabase
      .from('mission_solution_blueprints')
      .upsert(templateRows, { onConflict: 'mission_id,content_id', ignoreDuplicates: true });
  }

  // Write audit_log — use admin client so server actions can INSERT (no direct INSERT policy)
  const admin = await createAdminClient();
  void admin.from('audit_log').insert({
    entity_type: 'mission',
    entity_id: newMissionId,
    action: 'other',
    actor_id: user.id,
    before: null,
    after: 'draft',
    metadata: JSON.stringify({ event: 'mission_replicated', source_mission_id: sourceMissionId }),
  });

  revalidateTag('missions-list');
  revalidatePath(`/[locale]/missions/${source.slug as string}`, 'page');
  return { ok: true, slug: newMissionSlug };
}
