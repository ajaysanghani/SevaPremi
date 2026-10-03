'use server';

import { revalidatePath } from 'next/cache';
import { UpdateMeterSettingsSchema, meterLimitsFromForm } from '@sevapremi/validators';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { clearMeterSettingsCache } from '@/lib/meter/settings';

export type UpdateMeterResult = { ok: true } | { ok: false; error: string };

/**
 * Upsert the page-metering settings (kill-switch + per-tier limits) and write
 * an audit_log row. Super-admin only — enforced both here and by app_settings
 * RLS (writes go through the authed client so the policy is the real gate).
 */
export async function updateMeterSettings(input: unknown): Promise<UpdateMeterResult> {
  const parsed = UpdateMeterSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Not authenticated.' };

  const { data: roles } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', user.id)
    .is('revoked_at', null)
    .eq('role', 'super_admin')
    .limit(1);
  if (!roles || roles.length === 0) {
    return { ok: false, error: 'Super-admin only.' };
  }

  const limits = meterLimitsFromForm(parsed.data);
  const now = new Date().toISOString();

  // RLS (super_admin) is the real write gate — use the authed client.
  const { error } = await supabase.from('app_settings').upsert(
    [
      {
        key: 'public.meter.enabled',
        value: parsed.data.enabled,
        updated_by: user.id,
        updated_at: now,
      },
      { key: 'public.meter.limits', value: limits, updated_by: user.id, updated_at: now },
    ],
    { onConflict: 'key' },
  );
  if (error) return { ok: false, error: 'Could not save settings.' };

  // Audit through the service-role client (audit_log is append-only / locked down).
  const admin = await createAdminClient();
  await admin.from('audit_log').insert({
    entity_type: 'app_settings',
    entity_id: 'public.meter',
    event: 'meter_settings_update',
    actor_id: user.id,
    payload_jsonb: { enabled: parsed.data.enabled, limits },
    created_at: now,
  });

  // Drop the 60s cache so the change is live immediately, and refresh the page.
  clearMeterSettingsCache();
  revalidatePath('/[locale]/admin/settings', 'page');
  return { ok: true };
}
