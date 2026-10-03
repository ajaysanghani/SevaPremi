'use server';

import { createClient, createAdminClient } from '@/lib/supabase/server';
import {
  saveProfileSchema,
  saveBuilderProfileSchema,
  addProfilePlaceSchema,
  updateProfilePlaceSchema,
  usernameChangeSchema,
  displayNameSchema,
  updateIntroSchema,
} from '@sevapremi/validators';

const USERNAME_COOLDOWN_DAYS = 30;

export type ActionResult = { ok: true } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// Edit-target resolution.
//
// All edit actions act on the signed-in user's own profile by default. When a
// targetProfileId for a DIFFERENT profile is supplied (admin editing someone
// else from /u/<username>/edit), the caller must be editorial / super_admin —
// verified via the is_editorial() RPC, mirroring the DB RLS policy that is the
// real backstop. Admin edits are recorded in audit_log.
// ---------------------------------------------------------------------------
type TargetResult =
  | { ok: true; targetId: string; isAdminEdit: boolean }
  | { ok: false; error: string };

async function resolveEditTarget(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  targetProfileId?: string,
): Promise<TargetResult> {
  if (!targetProfileId || targetProfileId === userId) {
    return { ok: true, targetId: userId, isAdminEdit: false };
  }
  const { data: isEditorial } = await supabase.rpc('is_editorial');
  if (isEditorial !== true) {
    return { ok: false, error: 'You do not have permission to edit this profile.' };
  }
  return { ok: true, targetId: targetProfileId, isAdminEdit: true };
}

// Upsert profiles_i18n writing ONLY the fields the caller supplied. `undefined`
// keeps the stored value, `null` clears it — so a tagline-only save can never
// blank an existing bio (and vice versa).
async function upsertIntro(
  supabase: Awaited<ReturnType<typeof createClient>>,
  targetId: string,
  locale: string,
  fields: { tagline?: string | null; bio?: string | null },
): Promise<{ error: unknown }> {
  const { data: existing } = await supabase
    .from('profiles_i18n')
    .select('bio, tagline')
    .eq('profile_id', targetId)
    .eq('locale', locale)
    .maybeSingle();

  const { error } = await supabase.from('profiles_i18n').upsert(
    {
      profile_id: targetId,
      locale,
      bio: fields.bio === undefined ? ((existing?.bio as string | null) ?? null) : fields.bio,
      tagline:
        fields.tagline === undefined
          ? ((existing?.tagline as string | null) ?? null)
          : fields.tagline,
    },
    { onConflict: 'profile_id,locale' },
  );
  return { error };
}

async function auditAdminProfileEdit(
  actorId: string,
  targetId: string,
  event: string,
  meta: Record<string, unknown> = {},
): Promise<void> {
  const admin = await createAdminClient();
  // v2 audit_log schema: action + metadata. 'other' + metadata.event, matching
  // the admin/missions pattern (profile_admin_edit is not an enumerated action).
  // Must be awaited: supabase-js builders only execute on await/.then().
  const { error } = await admin.from('audit_log').insert({
    entity_type: 'profile',
    entity_id: targetId,
    action: 'other',
    actor_id: actorId,
    metadata: JSON.stringify({ event, ...meta }),
  });
  if (error) {
    console.error('audit_log insert failed for admin profile edit', { event, error });
  }
}

// ---------------------------------------------------------------------------
// updateUsername — change a username with a 30-day cooldown.
// Returns the new username on success so the client can redirect.
// ---------------------------------------------------------------------------
export async function updateUsername(
  input: unknown,
  targetProfileId?: string,
): Promise<ActionResult & { newUsername?: string }> {
  const parsed = usernameChangeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid username.' };
  }
  const { username: newUsername } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Sign in to change your username.' };

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  const { data: current } = await supabase
    .from('profiles')
    .select('username, username_changed_at')
    .eq('id', target.targetId)
    .single();

  if (current?.username_changed_at) {
    const changedAt = new Date(current.username_changed_at as string);
    const nextAllowed = new Date(changedAt.getTime() + USERNAME_COOLDOWN_DAYS * 86_400_000);
    if (Date.now() < nextAllowed.getTime()) {
      const daysLeft = Math.ceil((nextAllowed.getTime() - Date.now()) / 86_400_000);
      return {
        ok: false,
        error: `This username can be changed again in ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`,
      };
    }
  }

  // newUsername is lowercased by the schema; profiles.username is citext, so
  // eq is already case-insensitive (ilike would treat _ as a wildcard).
  if (newUsername !== (current?.username as string | undefined)?.toLowerCase()) {
    const { data: taken } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', newUsername)
      .neq('id', target.targetId)
      .maybeSingle();
    if (taken) return { ok: false, error: 'That username is already taken.' };
  }

  const { error: updateErr } = await supabase
    .from('profiles')
    .update({
      username: newUsername,
      username_changed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', target.targetId);

  // 23505: lost the race for the unique index — same outcome as the pre-check.
  if (updateErr?.code === '23505') return { ok: false, error: 'That username is already taken.' };
  if (updateErr) return { ok: false, error: 'Could not update username. Try again.' };
  if (target.isAdminEdit)
    await auditAdminProfileEdit(user.id, target.targetId, 'username_changed', {
      username: newUsername,
    });
  return { ok: true, newUsername };
}

// ---------------------------------------------------------------------------
// updateDisplayName — change a display name.
// ---------------------------------------------------------------------------
export async function updateDisplayName(
  input: unknown,
  targetProfileId?: string,
): Promise<ActionResult> {
  const parsed = displayNameSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid display name.' };
  }
  const { displayName } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Sign in to update the name.' };

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  const { error } = await supabase
    .from('profiles')
    .update({ display_name: displayName, updated_at: new Date().toISOString() })
    .eq('id', target.targetId);

  if (error) return { ok: false, error: 'Could not update display name.' };
  if (target.isAdminEdit)
    await auditAdminProfileEdit(user.id, target.targetId, 'display_name_changed', { displayName });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// updateIntro — inline tagline/bio edit from the profile page (profiles_i18n).
// Lighter than saveProfile (no personas/locality); used by InlineProfileEditor.
// ---------------------------------------------------------------------------
export async function updateIntro(
  locale: string,
  input: unknown,
  targetProfileId?: string,
): Promise<ActionResult> {
  const parsed = updateIntroSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { tagline, bio } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Sign in to save.' };

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  const { error } = await upsertIntro(supabase, target.targetId, locale, { tagline, bio });

  if (error) return { ok: false, error: 'Could not save your intro.' };
  if (target.isAdminEdit) await auditAdminProfileEdit(user.id, target.targetId, 'intro_updated');
  return { ok: true };
}

// ---------------------------------------------------------------------------
// saveProfile — updates profiles + profiles_i18n (bio/tagline)
// ---------------------------------------------------------------------------
export async function saveProfile(
  locale: string,
  input: unknown,
  targetProfileId?: string,
): Promise<ActionResult> {
  const parsed = saveProfileSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return { ok: false, error: first?.message ?? 'Invalid input.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'Sign in to save the profile.' };
  }

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  const { error: profileErr } = await supabase
    .from('profiles')
    .update({
      personas: data.personas,
      default_persona: data.defaultPersona,
      primary_locality_id: data.primaryLocalityId ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', target.targetId);

  if (profileErr) {
    return { ok: false, error: 'Could not update the profile.' };
  }

  if (data.bio !== undefined || data.tagline !== undefined) {
    const { error: i18nErr } = await upsertIntro(supabase, target.targetId, locale, {
      tagline: data.tagline,
      bio: data.bio,
    });
    if (i18nErr) {
      return { ok: false, error: 'Could not save the bio.' };
    }
  }

  if (target.isAdminEdit)
    await auditAdminProfileEdit(user.id, target.targetId, 'profile_saved', {
      personas: data.personas,
    });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// uploadAvatar — upload a profile photo to user-uploads/avatars/.
// Accepts a FormData with a 'file' field (validated server-side: image/*,
// max 2 MB). Overwrites any previous avatar for the same profile.
// ---------------------------------------------------------------------------
export async function uploadAvatar(
  formData: FormData,
  targetProfileId?: string,
): Promise<ActionResult & { url?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Sign in to upload a photo.' };

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'No file provided.' };
  }
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'Only image files are allowed.' };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { ok: false, error: 'Image must be under 2 MB.' };
  }

  // Derive a stable path: avatars/{profileId}.{ext}
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
  const safeExt = allowedExts.includes(ext) ? ext : 'jpg';
  const path = `avatars/${target.targetId}.${safeExt}`;

  const admin = await createAdminClient();
  const { error: uploadError } = await admin.storage
    .from('user-uploads')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) {
    return { ok: false, error: 'Could not upload the photo. Try again.' };
  }

  const {
    data: { publicUrl },
  } = admin.storage.from('user-uploads').getPublicUrl(path);

  // Bust the CDN cache by appending a version query string
  const versionedUrl = `${publicUrl}?v=${Date.now()}`;

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: versionedUrl, updated_at: new Date().toISOString() })
    .eq('id', target.targetId);

  if (updateError) return { ok: false, error: 'Photo uploaded but profile could not be updated.' };
  if (target.isAdminEdit) {
    await auditAdminProfileEdit(user.id, target.targetId, 'avatar_uploaded');
  }
  return { ok: true, url: versionedUrl };
}

// ---------------------------------------------------------------------------
// saveBuilderProfile — Profile Builder v2 wizard finish (ADR 008).
// Saves bio + tagline + primaryLocalityId WITHOUT touching personas. If the
// profile has no personas yet, silently sets the default ['sevapremi'].
// ---------------------------------------------------------------------------
export async function saveBuilderProfile(
  locale: string,
  input: unknown,
  targetProfileId?: string,
): Promise<ActionResult> {
  const parsed = saveBuilderProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Sign in to save the profile.' };

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  // Fetch current personas: if unset/empty, apply the silent default so
  // validate_profile_personas() does not reject the update.
  const { data: current } = await supabase
    .from('profiles')
    .select('personas')
    .eq('id', target.targetId)
    .single();

  const currentPersonas = (current?.personas as string[] | null) ?? [];
  const profileUpdate: Record<string, unknown> = {
    primary_locality_id: data.primaryLocalityId ?? null,
    updated_at: new Date().toISOString(),
  };
  if (currentPersonas.length === 0) {
    profileUpdate.personas = ['sevapremi'];
    profileUpdate.default_persona = 'sevapremi';
  }

  const { error: profileErr } = await supabase
    .from('profiles')
    .update(profileUpdate)
    .eq('id', target.targetId);

  if (profileErr) return { ok: false, error: 'Could not update the profile.' };

  if (data.bio !== undefined || data.tagline !== undefined) {
    const { error: i18nErr } = await upsertIntro(supabase, target.targetId, locale, {
      tagline: data.tagline,
      bio: data.bio,
    });
    if (i18nErr) return { ok: false, error: 'Could not save the bio.' };
  }

  if (target.isAdminEdit) {
    await auditAdminProfileEdit(user.id, target.targetId, 'builder_profile_saved');
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// addProfilePlace — add a new place
// ---------------------------------------------------------------------------
export async function addProfilePlace(
  input: unknown,
  targetProfileId?: string,
): Promise<ActionResult & { id?: string }> {
  const parsed = addProfilePlaceSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return { ok: false, error: first?.message ?? 'Invalid location data.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'Sign in to add locations.' };
  }

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  if (data.isPrimary) {
    // Clear existing primary so only one primary exists
    await supabase
      .from('profile_places')
      .update({ is_primary: false })
      .eq('profile_id', target.targetId)
      .eq('is_primary', true);
  }

  // Return the DB id so the client can edit/delete the new place without a
  // reload (a made-up client id would silently match zero rows).
  const { data: inserted, error } = await supabase
    .from('profile_places')
    .insert({
      profile_id: target.targetId,
      kind: data.kind,
      title: data.title,
      lat: data.lat ?? null,
      lng: data.lng ?? null,
      locality_id: data.localityId ?? null,
      is_primary: data.isPrimary,
      is_public: data.isPublic,
      sort_order: data.sortOrder,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return { ok: false, error: 'Could not add location.' };
  }
  if (target.isAdminEdit)
    await auditAdminProfileEdit(user.id, target.targetId, 'place_added', { title: data.title });
  return { ok: true, id: inserted.id as string };
}

// ---------------------------------------------------------------------------
// updateProfilePlace — update an existing place
// ---------------------------------------------------------------------------
export async function updateProfilePlace(
  input: unknown,
  targetProfileId?: string,
): Promise<ActionResult> {
  const parsed = updateProfilePlaceSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return { ok: false, error: first?.message ?? 'Invalid location data.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'Sign in to edit locations.' };
  }

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  if (data.isPrimary) {
    await supabase
      .from('profile_places')
      .update({ is_primary: false })
      .eq('profile_id', target.targetId)
      .eq('is_primary', true)
      .neq('id', data.id);
  }

  // select('id') so a zero-row match (gone, or RLS-hidden) is a visible
  // failure instead of a silent success.
  const { data: updated, error } = await supabase
    .from('profile_places')
    .update({
      kind: data.kind,
      title: data.title,
      lat: data.lat ?? null,
      lng: data.lng ?? null,
      locality_id: data.localityId ?? null,
      is_primary: data.isPrimary,
      is_public: data.isPublic,
      sort_order: data.sortOrder,
      updated_at: new Date().toISOString(),
    })
    .eq('id', data.id)
    .eq('profile_id', target.targetId)
    .select('id');

  if (error || !updated || updated.length === 0) {
    return { ok: false, error: 'Could not update location.' };
  }
  if (target.isAdminEdit)
    await auditAdminProfileEdit(user.id, target.targetId, 'place_updated', { placeId: data.id });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// deleteProfilePlace — delete a place
// ---------------------------------------------------------------------------
export async function deleteProfilePlace(
  id: string,
  targetProfileId?: string,
): Promise<ActionResult> {
  if (!id || typeof id !== 'string') {
    return { ok: false, error: 'Invalid location ID.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'Sign in to remove locations.' };
  }

  const target = await resolveEditTarget(supabase, user.id, targetProfileId);
  if (!target.ok) return target;

  const { data: deleted, error } = await supabase
    .from('profile_places')
    .delete()
    .eq('id', id)
    .eq('profile_id', target.targetId)
    .select('id');

  if (error || !deleted || deleted.length === 0) {
    return { ok: false, error: 'Could not remove location.' };
  }
  if (target.isAdminEdit)
    await auditAdminProfileEdit(user.id, target.targetId, 'place_deleted', { placeId: id });
  return { ok: true };
}
