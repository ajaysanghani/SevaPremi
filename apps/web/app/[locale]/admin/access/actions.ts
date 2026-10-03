'use server';

import { revalidatePath } from 'next/cache';
import { GrantPlatformRoleSchema, RevokePlatformRoleSchema } from '@sevapremi/validators';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isSuperAdmin } from '@/lib/auth/roles';

export type RoleActionResult = { ok: true } | { ok: false; error: string };

export type UserHit = { id: string; username: string | null; displayName: string | null };

/**
 * Search members by username/display_name for the grant picker. Super-admin
 * only. Read-only; profiles are publicly readable but we still gate the action
 * so it isn't a general directory endpoint.
 */
export async function searchUsers(query: string): Promise<UserHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(await isSuperAdmin(supabase, user.id))) return [];

  const { data } = await supabase
    .from('profiles')
    .select('id, username, display_name')
    .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
    .limit(10);
  return (data ?? []).map(
    (p: { id: string; username: string | null; display_name: string | null }) => ({
      id: p.id,
      username: p.username,
      displayName: p.display_name,
    }),
  );
}

/**
 * Grant a platform role to a user. Super-admin only — enforced here AND by
 * platform_roles RLS (the authed-client write is the real gate). `granted_by`
 * is taken from the session, never the client. Every grant writes audit_log.
 */
export async function grantRole(input: unknown): Promise<RoleActionResult> {
  const parsed = GrantPlatformRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated.' };
  if (!(await isSuperAdmin(supabase, user.id))) return { ok: false, error: 'Super-admin only.' };

  const { userId, role, scopeCategory, scopeLocalityId, scopeLanguage } = parsed.data;
  const now = new Date().toISOString();

  // RLS (is_super_admin) is the real write gate — use the authed client.
  const { data: row, error } = await supabase
    .from('platform_roles')
    .insert({
      user_id: userId,
      role,
      scope_category: scopeCategory ?? null,
      scope_locality_id: scopeLocalityId ?? null,
      scope_language: scopeLanguage ?? null,
      granted_by: user.id,
      granted_at: now,
    })
    .select('id')
    .single();
  if (error || !row) return { ok: false, error: 'Could not grant role.' };

  const admin = await createAdminClient();
  await admin.from('audit_log').insert({
    entity_type: 'platform_roles',
    entity_id: row.id,
    event: 'role_grant',
    actor_id: user.id,
    payload_jsonb: {
      targetUserId: userId,
      role,
      scope: { scopeCategory, scopeLocalityId, scopeLanguage },
    },
    created_at: now,
  });

  revalidatePath('/[locale]/admin/access', 'page');
  return { ok: true };
}

/**
 * Revoke a platform role (set revoked_at). Super-admin only. Anti-lockout:
 * a super_admin cannot revoke their own super_admin role, and the last active
 * super_admin row cannot be revoked. Every revoke writes audit_log.
 */
export async function revokeRole(input: unknown): Promise<RoleActionResult> {
  const parsed = RevokePlatformRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated.' };
  if (!(await isSuperAdmin(supabase, user.id))) return { ok: false, error: 'Super-admin only.' };

  const { roleId } = parsed.data;

  // Read the target row (RLS lets super_admin read any row) to apply guards.
  const { data: target } = await supabase
    .from('platform_roles')
    .select('id, user_id, role, revoked_at')
    .eq('id', roleId)
    .maybeSingle();
  if (!target) return { ok: false, error: 'Role not found.' };
  if (target.revoked_at) return { ok: false, error: 'Role already revoked.' };

  if (target.role === 'super_admin') {
    if (target.user_id === user.id) {
      return {
        ok: false,
        error: 'You cannot revoke your own super-admin role. Ask another super-admin.',
      };
    }
    const { count } = await supabase
      .from('platform_roles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'super_admin')
      .is('revoked_at', null);
    if ((count ?? 0) <= 1) {
      return { ok: false, error: 'Cannot revoke the last super-admin.' };
    }
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from('platform_roles')
    .update({ revoked_at: now })
    .eq('id', roleId);
  if (error) return { ok: false, error: 'Could not revoke role.' };

  const admin = await createAdminClient();
  await admin.from('audit_log').insert({
    entity_type: 'platform_roles',
    entity_id: roleId,
    event: 'role_revoke',
    actor_id: user.id,
    payload_jsonb: { targetUserId: target.user_id, role: target.role },
    created_at: now,
  });

  revalidatePath('/[locale]/admin/access', 'page');
  return { ok: true };
}
