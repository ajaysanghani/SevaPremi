import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import Image from 'next/image';
import { ExternalLink, FileText, Phone, Mail, MapPin } from 'lucide-react';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { canAccessAdminUnit } from '@/lib/auth/roles';
import { ReviewActions } from './_components/ReviewActions';
import { ReassignMentorPanel } from './_components/ReassignMentorPanel';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Saathi application',
  robots: { index: false, follow: false },
};

const STATUS_CLASSES: Record<string, string> = {
  submitted: 'bg-blue-100 text-blue-900',
  under_review: 'bg-amber-100 text-amber-900',
  approved: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-rose-100 text-rose-900',
  withdrawn: 'bg-gray-100 text-gray-700',
  completion_requested: 'bg-amber-100 text-amber-900',
  completed: 'bg-emerald-100 text-emerald-900',
  expired: 'bg-gray-100 text-gray-700',
};

function fmtDateTime(value: string | null, locale: string): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return value;
  }
}

export default async function AdminSaathiApplicationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'saathiAdminApplications.detail' });
  const tStatus = await getTranslations({
    locale,
    namespace: 'saathiAdminApplications.status',
  });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  if (!(await canAccessAdminUnit(supabase, 'saathi'))) redirect(`/${locale}`);

  const { data: app } = await supabase
    .from('saathi_applications')
    .select(
      'id, status, applicant_user_id, legal_full_name, phone, email, date_of_birth, aadhaar_last4, photo_path, video_intro_url, proposed_duration_months, proposed_hours_per_week, approved_duration_months, approved_hours_per_week, key_skills, locality_text, why_text, past_community_work_text, mentor_user_id, approved_at, approved_by, rejected_at, rejected_by, rejection_reason, offer_letter_path, completion_requested_at, completion_approved_at, completion_certificate_id, completion_certificate_path, hours_logged, created_at, updated_at',
    )
    .eq('id', id)
    .maybeSingle();
  if (!app) notFound();

  const photoUrl = supabase.storage.from('user-uploads').getPublicUrl(app.photo_path)
    .data.publicUrl;

  // Mentor + approver names — best-effort, RLS allows admin to read profiles
  const mentorAndApproverIds = [app.mentor_user_id, app.approved_by, app.rejected_by]
    .filter((x): x is string => Boolean(x))
    .filter((v, i, a) => a.indexOf(v) === i);
  let nameById: Record<string, string> = {};
  if (mentorAndApproverIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username')
      .in('id', mentorAndApproverIds);
    nameById = Object.fromEntries((profiles ?? []).map((p) => [p.id, p.username ?? '—']));
  }

  // Super-admin gate for the mentor-reassign panel. We do a separate role
  // lookup (rather than reusing is_saathi_admin) because reassignment is
  // strictly super_admin only — saathi_admins cannot reassign each other.
  const { data: superAdminRoles } = await supabase
    .from('moderator_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'super_admin')
    .is('revoked_at', null)
    .limit(1);
  const isSuperAdmin = (superAdminRoles ?? []).length > 0;

  // Fetch eligible mentors only if the viewer is super_admin AND the row is in
  // a reassignable state. RLS allows admins to read moderator_roles + profiles.
  let eligibleMentors: { id: string; username: string | null; full_name: string | null }[] = [];
  const reassignable =
    isSuperAdmin && (app.status === 'approved' || app.status === 'completion_requested');
  if (reassignable) {
    const { data: roleRows } = await supabase
      .from('moderator_roles')
      .select('user_id')
      .in('role', ['saathi_admin', 'super_admin'])
      .is('revoked_at', null);
    const candidateIds = Array.from(
      new Set((roleRows ?? []).map((r) => r.user_id as string).filter(Boolean)),
    );
    if (candidateIds.length > 0) {
      const { data: candidates } = await supabase
        .from('profiles')
        .select('id, username, full_name')
        .in('id', candidateIds);
      eligibleMentors = (candidates ?? []) as typeof eligibleMentors;
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm">
        <Link href="/admin/saathi/applications" className="text-indigo-700 hover:underline">
          ← {t('backToQueue')}
        </Link>
      </nav>

      <header className="mb-8 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{app.legal_full_name}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('appReference', { ref: app.id.slice(0, 8) })} · {fmtDateTime(app.created_at, locale)}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${
            STATUS_CLASSES[app.status] ?? 'bg-gray-100 text-gray-700'
          }`}
        >
          {tStatus(app.status)}
        </span>
      </header>

      <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
        {/* Photo */}
        <div className="lg:row-span-1">
          <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
            <Image
              src={photoUrl}
              alt={`${app.legal_full_name} — applicant photo`}
              fill
              sizes="(min-width: 1024px) 200px, 100vw"
              className="object-cover"
              unoptimized
            />
          </div>
        </div>

        <div className="space-y-6">
          {/* Identity card */}
          <section className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              {t('sections.identity')}
            </h2>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium text-gray-500">{t('fields.phone')}</dt>
                <dd className="text-gray-900">
                  <a
                    href={`tel:${app.phone}`}
                    className="inline-flex items-center gap-1 hover:text-indigo-700"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {app.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">{t('fields.email')}</dt>
                <dd className="text-gray-900">
                  <a
                    href={`mailto:${app.email}`}
                    className="inline-flex items-center gap-1 hover:text-indigo-700"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {app.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">{t('fields.locality')}</dt>
                <dd className="inline-flex items-center gap-1 text-gray-900">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {app.locality_text}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">{t('fields.dateOfBirth')}</dt>
                <dd className="text-gray-900">{app.date_of_birth ?? '—'}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">{t('fields.aadhaarLast4')}</dt>
                <dd className="font-mono text-gray-900">**** **** {app.aadhaar_last4}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">{t('fields.aadhaarScan')}</dt>
                <dd>
                  <a
                    href={`/${locale}/admin/saathi/applications/${app.id}/aadhaar`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-700 hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('viewAadhaar')}
                  </a>
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-gray-500">{t('aadhaarAuditNote')}</p>
          </section>

          {/* Fellowship */}
          <section className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              {t('sections.fellowship')}
            </h2>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium text-gray-500">{t('fields.proposedDuration')}</dt>
                <dd className="text-gray-900">
                  {t('months', { count: app.proposed_duration_months })}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">{t('fields.proposedHours')}</dt>
                <dd className="text-gray-900">
                  {t('hoursPerWeek', { count: app.proposed_hours_per_week })}
                </dd>
              </div>
              {app.approved_duration_months ? (
                <>
                  <div>
                    <dt className="font-medium text-gray-500">{t('fields.approvedDuration')}</dt>
                    <dd className="text-gray-900">
                      {t('months', { count: app.approved_duration_months })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-gray-500">{t('fields.approvedHours')}</dt>
                    <dd className="text-gray-900">
                      {t('hoursPerWeek', { count: app.approved_hours_per_week ?? 0 })}
                    </dd>
                  </div>
                </>
              ) : null}
              <div className="sm:col-span-2">
                <dt className="font-medium text-gray-500">{t('fields.skills')}</dt>
                <dd className="mt-1 flex flex-wrap gap-2">
                  {app.key_skills.length === 0 ? (
                    <span className="text-gray-500">—</span>
                  ) : (
                    (app.key_skills as string[]).map((s: string) => (
                      <span
                        key={s}
                        className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-900"
                      >
                        {s}
                      </span>
                    ))
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-medium text-gray-500">{t('fields.videoIntro')}</dt>
                <dd>
                  <a
                    href={app.video_intro_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 break-all text-indigo-700 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {app.video_intro_url}
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          {/* Story */}
          <section className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-500">
              {t('sections.story')}
            </h2>
            <div className="space-y-4 text-sm">
              <div>
                <dt className="mb-1 font-medium text-gray-500">{t('fields.why')}</dt>
                <dd className="whitespace-pre-line text-gray-900">{app.why_text}</dd>
              </div>
              {app.past_community_work_text ? (
                <div>
                  <dt className="mb-1 font-medium text-gray-500">{t('fields.pastWork')}</dt>
                  <dd className="whitespace-pre-line text-gray-900">
                    {app.past_community_work_text}
                  </dd>
                </div>
              ) : null}
            </div>
          </section>

          {/* Decision history */}
          {app.approved_at || app.rejected_at ? (
            <section className="rounded-lg border border-gray-100 bg-gray-50 p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">
                {t('sections.decision')}
              </h2>
              {app.approved_at ? (
                <p className="text-sm text-gray-700">
                  {t('approvedAt', {
                    when: fmtDateTime(app.approved_at, locale),
                    by: (app.approved_by && nameById[app.approved_by]) ?? '—',
                  })}
                </p>
              ) : null}
              {app.rejected_at ? (
                <div className="text-sm text-gray-700">
                  <p>
                    {t('rejectedAt', {
                      when: fmtDateTime(app.rejected_at, locale),
                      by: (app.rejected_by && nameById[app.rejected_by]) ?? '—',
                    })}
                  </p>
                  {app.rejection_reason ? (
                    <p className="mt-2 whitespace-pre-line border-l-2 border-rose-300 pl-3 text-gray-800">
                      {app.rejection_reason}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {app.mentor_user_id ? (
                <p className="mt-2 text-sm text-gray-700">
                  {t('mentor', {
                    name: nameById[app.mentor_user_id] ?? '—',
                  })}
                </p>
              ) : null}
            </section>
          ) : null}

          {/* Offer letter (admin-side download) */}
          {app.status === 'approved' && app.offer_letter_path ? (
            <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-emerald-900">
                {t('offerLetterTitle')}
              </h2>
              <a
                href={`/${locale}/admin/saathi/applications/${app.id}/offer-letter`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                {t('offerLetterDownload')}
              </a>
            </section>
          ) : null}

          {/* Certificate (admin-side download) */}
          {app.status === 'completed' && app.completion_certificate_path ? (
            <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-emerald-900">
                {t('certificateTitle')}
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`/${locale}/admin/saathi/applications/${app.id}/certificate`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  {t('certificateDownload')}
                </a>
                {app.completion_certificate_id ? (
                  <span className="font-mono text-xs text-emerald-900">
                    {app.completion_certificate_id}
                  </span>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Review actions (status-driven) */}
          <ReviewActions
            applicationId={app.id}
            status={app.status}
            proposedDurationMonths={app.proposed_duration_months}
            proposedHoursPerWeek={app.proposed_hours_per_week}
            isMentor={app.mentor_user_id === user.id}
            hoursLogged={app.hours_logged ?? 0}
          />

          {/* Mentor reassignment — super_admin only, only on reassignable rows */}
          {reassignable ? (
            <ReassignMentorPanel
              applicationId={app.id}
              currentMentorId={app.mentor_user_id}
              eligibleMentors={eligibleMentors}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
