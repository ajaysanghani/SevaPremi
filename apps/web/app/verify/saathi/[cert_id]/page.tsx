import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import type { PersonaKey } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { track } from '@sevapremi/analytics';

export const personas: PersonaKey[] = ['sevapremi', 'donor', 'leader'];

// =============================================================================
// Public Saathi-certificate verification.
//
// URL: /verify/saathi/<cert_id> — NO locale prefix on purpose. The verify
// surface is bearer-by-id + index-friendly + works without auth. Anyone with
// the certificate ID printed on the PDF can hit this route and see the same
// public-friendly fields the cert prints.
//
// We call public.saathi_certificate_view(p_cert_id) — a SECURITY DEFINER
// function that returns 0 rows for unknown / non-completed ids. No PII in
// the response (no phone, email, mentor email, applicant_user_id).
// =============================================================================

export const dynamic = 'force-dynamic';

const APP_NAME = 'SevaPremi';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cert_id: string }>;
}): Promise<Metadata> {
  const { cert_id } = await params;
  return {
    title: `Verify Saathi certificate ${cert_id} · ${APP_NAME}`,
    description: `Public verification of SevaPremi Saathi Fellowship certificate ${cert_id}.`,
    robots: { index: true, follow: true },
  };
}

type VerifyRow = {
  legal_full_name: string;
  locality_text: string;
  approved_duration_months: number;
  hours_logged: number;
  mentor_name: string;
  completion_approved_at: string;
  completion_certificate_sha256: string | null;
};

function fmtLong(value: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return value;
  }
}

export default async function VerifySaathiCertificatePage({
  params,
}: {
  params: Promise<{ cert_id: string }>;
}) {
  const { cert_id } = await params;
  // Defensive — block any path that would not match SP-YYYY-XXXXXX shape.
  // The DB function returns 0 rows for malformed too, but bailing early
  // avoids an unnecessary RPC.
  const cleanId = cert_id.toUpperCase();
  const valid = /^SP-\d{4}-[A-F0-9]{6}$/.test(cleanId);

  let row: VerifyRow | null = null;
  if (valid) {
    const supabase = await createClient();
    const { data } = await supabase.rpc('saathi_certificate_view', { p_cert_id: cleanId });
    if (Array.isArray(data) && data.length > 0) {
      row = data[0] as VerifyRow;
    }
    if (row) {
      void track({
        event: 'saathi_certificate_verified_publicly',
        locale: 'unknown',
        entity_type: 'saathi_application',
        entity_id: 'public_verify',
        stage: 'recruitment',
        viewer_personas: [],
      });
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <header className="mb-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-700">
          {APP_NAME} · Saathi Fellowship
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Certificate Verification
        </h1>
        <p className="mt-1 font-mono text-sm text-gray-500">{cleanId}</p>
      </header>

      {row ? (
        <article className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-8 shadow-sm">
          <div className="mb-6 flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            <p className="text-sm font-semibold uppercase tracking-wider">Verified</p>
          </div>

          <p className="mb-1 text-sm uppercase tracking-wider text-gray-500">Awarded to</p>
          <p className="mb-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            {row.legal_full_name}
          </p>
          <p className="mb-8 text-base text-gray-700">of {row.locality_text}</p>

          <p className="mb-6 leading-relaxed text-gray-800">
            successfully completed the SevaPremi Saathi Fellowship under the mentorship of{' '}
            <span className="font-semibold">{row.mentor_name}</span>, contributing{' '}
            <span className="font-semibold">{row.hours_logged}</span> hours of verified work over a{' '}
            <span className="font-semibold">{row.approved_duration_months}</span>-month fellowship.
          </p>

          <dl className="grid gap-4 border-t border-emerald-200 pt-6 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wider text-gray-500">Duration</dt>
              <dd className="mt-1 font-semibold text-gray-900">
                {row.approved_duration_months}{' '}
                {row.approved_duration_months === 1 ? 'month' : 'months'}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-gray-500">Hours logged</dt>
              <dd className="mt-1 font-semibold text-gray-900">{row.hours_logged}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-gray-500">Completed</dt>
              <dd className="mt-1 font-semibold text-gray-900">
                {fmtLong(row.completion_approved_at)}
              </dd>
            </div>
          </dl>

          {row.completion_certificate_sha256 ? (
            <div className="mt-6 border-t border-emerald-200 pt-6">
              <p className="text-xs uppercase tracking-wider text-gray-500">PDF SHA-256</p>
              <p className="mt-1 break-all font-mono text-xs text-gray-700">
                {row.completion_certificate_sha256}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Compare with the SHA-256 of your downloaded PDF to confirm it has not been modified.
              </p>
            </div>
          ) : null}
        </article>
      ) : (
        <article className="rounded-lg border border-rose-200 bg-rose-50/40 p-8 text-center shadow-sm">
          <div className="mb-3 flex items-center justify-center gap-2 text-rose-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <p className="text-sm font-semibold uppercase tracking-wider">
              {valid ? 'Not found' : 'Invalid certificate ID'}
            </p>
          </div>
          <p className="text-sm text-gray-700">
            {valid
              ? 'No SevaPremi Saathi certificate matches this ID. The ID may be mistyped, or the certificate has been revoked.'
              : 'Certificate IDs look like SP-YYYY-XXXXXX (e.g. SP-2026-A4F2C9). Please re-check what is printed on the certificate.'}
          </p>
        </article>
      )}

      <footer className="mt-10 border-t border-gray-100 pt-6 text-center text-xs text-gray-500">
        <p>
          SevaPremi is a brand of <span className="font-semibold">10xGrowth</span>, a registered
          proprietorship in India. Proprietor: Ajay Sanghani.
        </p>
        <p className="mt-2">
          <Link href="/" className="text-indigo-700 hover:underline">
            Back to SevaPremi
          </Link>
        </p>
      </footer>
    </main>
  );
}
