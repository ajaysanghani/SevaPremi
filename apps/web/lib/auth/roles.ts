import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Returns true when the current user can administer the given unit
 * (/admin/<unitSlug>). Delegates to the is_unit_admin(p_unit_slug) SQL
 * function which checks super_admin + unit_admin_<slug> roles.
 *
 * Also accepts the legacy saathi_admin role for the 'saathi' unit via the
 * sa_select_admin RLS policy — but this helper is the canonical gate for all
 * new /admin/<unit> surfaces.
 */
export async function canAccessAdminUnit(
  supabase: SupabaseClient,
  unitSlug: string,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_unit_admin', { p_unit_slug: unitSlug });
  if (error) return false;
  return data === true;
}

/**
 * The platform_roles helpers below all filter on user_id explicitly.
 *
 * platform_roles_select RLS is `user_id = auth.uid() or is_super_admin()`, so it
 * does NOT scope the read to the caller — a super_admin reads every row in the
 * table — and any future policy that widens SELECT would silently widen these
 * gates with it. The `.eq('user_id', …)` in each helper is the gate; RLS is the
 * second layer, not the first.
 *
 * userId is a parameter rather than an internal supabase.auth.getUser() because
 * every call site has already resolved the user for its own null check. A falsy
 * userId (anon viewer) fails closed without issuing a query.
 */

/**
 * Returns the given user's active platform roles as strings.
 * Unit-admin roles are returned as 'unit_admin_<slug>'.
 */
export async function getMyPlatformRoles(
  supabase: SupabaseClient,
  userId: string | null | undefined,
): Promise<string[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', userId)
    .is('revoked_at', null);
  if (error) return [];
  return (data ?? []).map((r: { role: string }) => r.role);
}

/** True when the given user holds an active super_admin role. */
export async function isSuperAdmin(
  supabase: SupabaseClient,
  userId: string | null | undefined,
): Promise<boolean> {
  if (!userId) return false;
  const { data, error } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', userId)
    .eq('role', 'super_admin')
    .is('revoked_at', null)
    .limit(1);
  if (error) return false;
  return (data ?? []).length > 0;
}

/**
 * True when the given user holds any platform-wide moderation role.
 * Mirrors the SQL can_moderate() gate (super_admin | content_admin | moderator).
 *
 * Wider than isContentAdmin by one role. Use this — not isContentAdmin — on
 * surfaces whose RLS policies or triggers gate on can_moderate(), so the page
 * and the database agree on who is allowed in. A moderator blocked by the UI
 * but accepted by the DB (or vice versa) is a bug either way.
 */
export async function canModerate(
  supabase: SupabaseClient,
  userId: string | null | undefined,
): Promise<boolean> {
  if (!userId) return false;
  const { data, error } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', userId)
    .in('role', ['super_admin', 'content_admin', 'moderator'])
    .is('revoked_at', null)
    .limit(1);
  if (error) return false;
  return (data ?? []).length > 0;
}

/**
 * True when the given user holds an active content_admin or super_admin role.
 * Mirrors the SQL is_content_admin() gate. Used by community surfaces that are
 * not a revenue "unit" (e.g. blueprint payout KYC review).
 */
export async function isContentAdmin(
  supabase: SupabaseClient,
  userId: string | null | undefined,
): Promise<boolean> {
  if (!userId) return false;
  const { data, error } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', userId)
    .in('role', ['super_admin', 'content_admin'])
    .is('revoked_at', null)
    .limit(1);
  if (error) return false;
  return (data ?? []).length > 0;
}
