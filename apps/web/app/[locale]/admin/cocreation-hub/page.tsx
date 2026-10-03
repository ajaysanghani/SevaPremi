import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { HUB_ORG_TYPES } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — CoCreation Hub applications',
  robots: { index: false, follow: false },
};

const ORG_TYPE_LABELS: Record<string, string> = {
  academic: 'Academic',
  corporate: 'Corporate',
  ngo: 'NGO',
  community: 'Community',
  government: 'Government',
  startup: 'Startup',
  incubator_coworking: 'Incubator/Coworking',
  professional_association: 'Association',
  rwa: 'RWA',
  village_panchayat: 'Panchayat',
  shg: 'SHG',
  religious_spiritual: 'Religious/Spiritual',
  youth: 'Youth',
};

const EXPECTED_LABELS: Record<string, string> = {
  under_10: 'Under 10',
  '10_15': '10–15',
  '15_30': '15–30',
  '30_plus': '30+',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fmtDate(value: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return value;
  }
}

type SignalRow = {
  id: string;
  org_type: string;
  org_name: string;
  contact_name: string;
  role_in_org: string | null;
  phone: string; // redacted by the safe view (e.g. ***00)
  email: string | null; // redacted by the safe view (e.g. ***@...)
  locality_text: string;
  expected_members: string | null;
  circles_interested: string[];
  why_text: string | null;
  source: string;
  created_at: string;
};

export default async function AdminCoCreationHubPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ org?: string; reveal?: string }>;
}) {
  const { locale } = await params;
  const { org: orgFilter, reveal } = await searchParams;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { data: isEditorial } = await supabase.rpc('is_editorial');
  if (isEditorial !== true) redirect(`/${locale}`);

  // List reads the PII-safe view (hard rule 10) — phone/email arrive redacted.
  let query = supabase
    .from('hub_interest_signals_safe')
    .select(
      'id, org_type, org_name, contact_name, role_in_org, phone, email, locality_text, expected_members, circles_interested, why_text, source, created_at',
    )
    .order('created_at', { ascending: false })
    .limit(200);
  if (orgFilter && (HUB_ORG_TYPES as readonly string[]).includes(orgFilter)) {
    query = query.eq('org_type', orgFilter);
  }
  const { data } = await query;
  const signals = (data ?? []) as SignalRow[];

  // Explicit per-row reveal: the ONLY raw-table read on this surface — one
  // row, on a deliberate editorial click (the justification rule 10 asks
  // for). RLS still gates it to editorial.
  let revealed: { id: string; phone: string; email: string | null } | null = null;
  if (reveal && UUID_RE.test(reveal)) {
    const { data: raw } = await supabase
      .from('hub_interest_signals')
      .select('id, phone, email')
      .eq('id', reveal)
      .maybeSingle();
    revealed = raw ?? null;
  }

  // Counts per org type for the filter pills (RLS-trimmed for the caller).
  const { data: rawCounts } = await supabase.from('hub_interest_signals_safe').select('org_type');
  const counts = (rawCounts ?? []).reduce<Record<string, number>>((acc, r) => {
    acc[r.org_type] = (acc[r.org_type] ?? 0) + 1;
    return acc;
  }, {});
  const total = (rawCounts ?? []).length;

  const listHref = orgFilter ? `/admin/cocreation-hub?org=${orgFilter}` : '/admin/cocreation-hub';
  const revealHref = (id: string) => `${listHref}${orgFilter ? '&' : '?'}reveal=${id}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          CoCreation Hub applications
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Leads from the{' '}
          <Link href="/cocreation-hub" className="text-indigo-800 underline underline-offset-2">
            /cocreation-hub
          </Link>{' '}
          apply form, newest first. Contact details stay redacted until you reveal a row; follow up
          on WhatsApp or email within two working days.
        </p>
      </header>

      {/* Org-type filter pills */}
      <nav aria-label="Filter by organization type" className="mb-6 flex flex-wrap gap-2">
        <FilterPill active={!orgFilter} href="/admin/cocreation-hub">
          All ({total})
        </FilterPill>
        {HUB_ORG_TYPES.filter((t) => (counts[t] ?? 0) > 0).map((t) => (
          <FilterPill key={t} active={orgFilter === t} href={`/admin/cocreation-hub?org=${t}`}>
            {ORG_TYPE_LABELS[t] ?? t} ({counts[t]})
          </FilterPill>
        ))}
      </nav>

      {signals.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-sm text-gray-600">
          No applications yet{orgFilter ? ' for this organization type' : ''}. New submissions from
          the landing page appear here immediately.
        </p>
      ) : (
        <ul className="space-y-4">
          {signals.map((s) => {
            const isRevealed = revealed?.id === s.id;
            const phone = isRevealed ? revealed!.phone : s.phone;
            const email = isRevealed ? revealed!.email : s.email;
            return (
              <li key={s.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold text-gray-900">{s.org_name}</h2>
                  <span className="text-xs text-gray-500">{fmtDate(s.created_at)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 font-semibold text-indigo-900">
                    {ORG_TYPE_LABELS[s.org_type] ?? s.org_type}
                  </span>
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-gray-700">
                    {s.locality_text}
                  </span>
                  {s.expected_members ? (
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-gray-700">
                      {EXPECTED_LABELS[s.expected_members] ?? s.expected_members} members
                    </span>
                  ) : null}
                  {s.source !== 'landing_page' ? (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">
                      via {s.source}
                    </span>
                  ) : null}
                </div>
                <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm text-gray-800 sm:grid-cols-2">
                  <div>
                    <dt className="inline font-medium text-gray-500">Contact: </dt>
                    <dd className="inline">
                      {s.contact_name}
                      {s.role_in_org ? ` — ${s.role_in_org}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-gray-500">Phone: </dt>
                    <dd className="inline">
                      {isRevealed ? (
                        <a href={`tel:${phone}`} className="underline underline-offset-2">
                          {phone}
                        </a>
                      ) : (
                        <span>
                          {phone}
                          <span className="sr-only"> (redacted until revealed)</span>
                        </span>
                      )}
                    </dd>
                  </div>
                  {email ? (
                    <div>
                      <dt className="inline font-medium text-gray-500">Email: </dt>
                      <dd className="inline">
                        {isRevealed ? (
                          <a href={`mailto:${email}`} className="underline underline-offset-2">
                            {email}
                          </a>
                        ) : (
                          <span>
                            {email}
                            <span className="sr-only"> (redacted until revealed)</span>
                          </span>
                        )}
                      </dd>
                    </div>
                  ) : null}
                  {s.circles_interested.length > 0 ? (
                    <div className="sm:col-span-2">
                      <dt className="inline font-medium text-gray-500">Circles: </dt>
                      <dd className="inline">{s.circles_interested.join(', ')}</dd>
                    </div>
                  ) : null}
                  {s.why_text ? (
                    <div className="sm:col-span-2">
                      <dt className="inline font-medium text-gray-500">Why: </dt>
                      <dd className="inline whitespace-pre-line">{s.why_text}</dd>
                    </div>
                  ) : null}
                </dl>
                <div className="mt-3">
                  {isRevealed ? (
                    <Link
                      href={listHref}
                      className="inline-flex min-h-[36px] items-center rounded-full bg-gray-100 px-3.5 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-200"
                    >
                      Hide contact
                    </Link>
                  ) : (
                    <Link
                      href={revealHref(s.id)}
                      className="inline-flex min-h-[36px] items-center rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-900 hover:bg-indigo-100"
                    >
                      Reveal contact
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function FilterPill({
  active,
  href,
  children,
}: {
  active: boolean;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active ? 'bg-indigo-900 text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
      }`}
    >
      {children}
    </Link>
  );
}
