'use server';

import {
  saathiApplicationFormSchema,
  saathiApplicationFileLimits,
  isAcceptedAadhaarMime,
  isAcceptedPhotoMime,
} from '@sevapremi/validators';
import { track } from '@sevapremi/analytics';
import { createClient } from '@/lib/supabase/server';

export type SubmitApplicationResult =
  | { ok: true; applicationId: string }
  | { ok: false; error: string; field?: string };

const ERR = {
  loginRequired: 'loginRequired',
  duplicate: 'duplicate',
  validation: 'validation',
  uploadFailed: 'uploadFailed',
  fileTooLarge: 'fileTooLarge',
  fileType: 'fileType',
  generic: 'generic',
} as const;

function inferAadhaarExtension(mime: string): string {
  switch (mime) {
    case 'application/pdf':
      return 'pdf';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

function inferPhotoExtension(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

export async function submitSaathiApplication(
  formData: FormData,
): Promise<SubmitApplicationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: ERR.loginRequired };

  // -- Files ----------------------------------------------------------------
  const aadhaarFile = formData.get('aadhaarFile');
  const photoFile = formData.get('photoFile');
  if (!(aadhaarFile instanceof File) || aadhaarFile.size === 0) {
    return { ok: false, error: ERR.validation, field: 'aadhaarFile' };
  }
  if (!(photoFile instanceof File) || photoFile.size === 0) {
    return { ok: false, error: ERR.validation, field: 'photoFile' };
  }
  if (aadhaarFile.size > saathiApplicationFileLimits.aadhaar.maxBytes) {
    return { ok: false, error: ERR.fileTooLarge, field: 'aadhaarFile' };
  }
  if (photoFile.size > saathiApplicationFileLimits.photo.maxBytes) {
    return { ok: false, error: ERR.fileTooLarge, field: 'photoFile' };
  }
  if (!isAcceptedAadhaarMime(aadhaarFile.type)) {
    return { ok: false, error: ERR.fileType, field: 'aadhaarFile' };
  }
  if (!isAcceptedPhotoMime(photoFile.type)) {
    return { ok: false, error: ERR.fileType, field: 'photoFile' };
  }

  // -- Text fields ----------------------------------------------------------
  const keySkillsRaw = (formData.get('keySkills') ?? '').toString();
  const dobRaw = (formData.get('dateOfBirth') ?? '').toString().trim();

  const candidate = {
    legalFullName: (formData.get('legalFullName') ?? '').toString().trim(),
    phone: (formData.get('phone') ?? '').toString().trim(),
    email: (formData.get('email') ?? '').toString().trim(),
    dateOfBirth: dobRaw === '' ? undefined : dobRaw,
    aadhaarLast4: (formData.get('aadhaarLast4') ?? '').toString().trim(),
    videoIntroUrl: (formData.get('videoIntroUrl') ?? '').toString().trim(),
    proposedDurationMonths: Number(formData.get('proposedDurationMonths')),
    proposedHoursPerWeek: Number(formData.get('proposedHoursPerWeek')),
    keySkills: keySkillsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    localityText: (formData.get('localityText') ?? '').toString().trim(),
    whyText: (formData.get('whyText') ?? '').toString().trim(),
    pastCommunityWorkText: (formData.get('pastCommunityWorkText') ?? '').toString(),
    charterReadConfirmed: formData.get('charterReadConfirmed') === 'on',
    noPoliticalRoleConfirmed: formData.get('noPoliticalRoleConfirmed') === 'on',
    age18PlusConfirmed: formData.get('age18PlusConfirmed') === 'on',
  };

  const parsed = saathiApplicationFormSchema.safeParse(candidate);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? ERR.validation,
      field: String(first?.path[0] ?? ''),
    };
  }
  const data = parsed.data;

  // -- Pre-flight: bail if user already has an active application ----------
  // The unique partial index will defend against races, but we want a clean
  // error message before incurring two storage uploads.
  const { data: existing } = await supabase
    .from('saathi_applications')
    .select('id')
    .eq('applicant_user_id', user.id)
    .in('status', ['submitted', 'under_review', 'approved', 'completion_requested'])
    .maybeSingle();
  if (existing) return { ok: false, error: ERR.duplicate };

  // -- Upload Aadhaar (private-evidence) -----------------------------------
  const ts = Date.now();
  const aadhaarExt = inferAadhaarExtension(aadhaarFile.type);
  const photoExt = inferPhotoExtension(photoFile.type);
  const aadhaarPath = `saathi/${user.id}/${ts}/aadhaar.${aadhaarExt}`;
  const photoPath = `saathi/${user.id}/${ts}/photo.${photoExt}`;

  const { error: aadhaarUploadErr } = await supabase.storage
    .from('private-evidence')
    .upload(aadhaarPath, aadhaarFile, { contentType: aadhaarFile.type, upsert: false });
  if (aadhaarUploadErr) return { ok: false, error: ERR.uploadFailed, field: 'aadhaarFile' };

  const { error: photoUploadErr } = await supabase.storage
    .from('user-uploads')
    .upload(photoPath, photoFile, { contentType: photoFile.type, upsert: false });
  if (photoUploadErr) {
    // Clean up the Aadhaar upload — we are about to bail.
    await supabase.storage.from('private-evidence').remove([aadhaarPath]);
    return { ok: false, error: ERR.uploadFailed, field: 'photoFile' };
  }

  // -- Insert row -----------------------------------------------------------
  const { data: inserted, error: insertErr } = await supabase
    .from('saathi_applications')
    .insert({
      applicant_user_id: user.id,
      legal_full_name: data.legalFullName,
      phone: data.phone,
      email: data.email,
      date_of_birth: data.dateOfBirth ?? null,
      aadhaar_last4: data.aadhaarLast4,
      aadhaar_card_image_path: aadhaarPath,
      photo_path: photoPath,
      video_intro_url: data.videoIntroUrl,
      proposed_duration_months: data.proposedDurationMonths,
      proposed_hours_per_week: data.proposedHoursPerWeek,
      key_skills: data.keySkills,
      locality_text: data.localityText,
      why_text: data.whyText,
      past_community_work_text: data.pastCommunityWorkText ?? null,
      charter_read_confirmed: true,
      no_political_role_confirmed: true,
      age_18_plus_confirmed: true,
      source_signal_id: data.sourceSignalId ?? null,
    })
    .select('id')
    .single();

  if (insertErr || !inserted) {
    // Clean up both uploads — the row never landed.
    await supabase.storage.from('private-evidence').remove([aadhaarPath]);
    await supabase.storage.from('user-uploads').remove([photoPath]);
    // Postgres unique-violation = 23505 (one-active-per-user index)
    if (insertErr?.code === '23505') return { ok: false, error: ERR.duplicate };
    return { ok: false, error: ERR.generic };
  }

  await track({
    event: 'saathi_application_submitted',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: inserted.id,
    stage: 'recruitment',
    viewer_personas: [],
    proposed_duration_months: data.proposedDurationMonths,
    proposed_hours_per_week: data.proposedHoursPerWeek,
    has_video: true,
    has_aadhaar: true,
  });

  return { ok: true, applicationId: inserted.id };
}

export type WithdrawApplicationResult = { ok: true } | { ok: false; error: string };

export async function withdrawSaathiApplication(
  applicationId: string,
): Promise<WithdrawApplicationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'loginRequired' };

  // RLS allows status flip from {submitted, under_review} → 'withdrawn' on
  // own row only. The immutability trigger blocks every other change.
  const { error, data } = await supabase
    .from('saathi_applications')
    .update({ status: 'withdrawn' })
    .eq('id', applicationId)
    .eq('applicant_user_id', user.id)
    .in('status', ['submitted', 'under_review'])
    .select('id')
    .maybeSingle();

  if (error || !data) return { ok: false, error: 'generic' };

  await track({
    event: 'saathi_application_withdrawn',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: applicationId,
    stage: 'recruitment',
    viewer_personas: [],
  });

  return { ok: true };
}

// -----------------------------------------------------------------------------
// requestCompletionSaathiApplication — applicant flips approved → completion_requested.
// Hours_logged is self-declared; mentor verifies before approving completion.
// -----------------------------------------------------------------------------
export type RequestCompletionResult = { ok: true } | { ok: false; error: string };

export async function requestCompletionSaathiApplication(
  applicationId: string,
  hoursLogged: number,
): Promise<RequestCompletionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'loginRequired' };

  if (
    !Number.isFinite(hoursLogged) ||
    !Number.isInteger(hoursLogged) ||
    hoursLogged < 0 ||
    hoursLogged > 5000
  ) {
    return { ok: false, error: 'invalidHours' };
  }

  const { error } = await supabase.rpc('saathi_app_request_completion', {
    p_app_id: applicationId,
    p_hours_logged: hoursLogged,
  });
  if (error) {
    if (error.message.includes('not yours') || error.message.includes('not in approved state')) {
      return { ok: false, error: 'notEligible' };
    }
    return { ok: false, error: 'generic' };
  }

  await track({
    event: 'saathi_application_completion_requested',
    locale: 'unknown',
    entity_type: 'saathi_application',
    entity_id: applicationId,
    stage: 'recruitment',
    viewer_personas: [],
    hours_logged: hoursLogged,
  });

  return { ok: true };
}
