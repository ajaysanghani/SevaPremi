import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { canModerate } from '@/lib/auth/roles';
import { verifyStakeholder, unverifyStakeholder } from '../../stakeholders/actions';

export const personas: PersonaKey[] = ['leader'];

export const metadata: Metadata = {
  title: 'Admin — Pending Stakeholders',
  robots: { index: false, follow: false },
};

export default async function AdminStakeholdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  // Explicit role gate. RLS is NOT an access control signal here: the
  // stakeholders_select policy allows `created_by = auth.uid()`, so any member
  // sees their own unverified rows and would get a working Verify button. Same
  // class of hole as the one closed on /admin/inbox in PR #214.
  if (!(await canModerate(supabase, user.id))) redirect(`/${locale}`);

  const { data: pending } = await supabase
    .from('stakeholders')
    .select(
      'id, slug, name, role, description, state, district, created_at, verified, profiles ( username )',
    )
    .eq('verified', false)
    .order('created_at', { ascending: true })
    .limit(100);

  const { data: recent } = await supabase
    .from('stakeholders')
    .select('id, slug, name, role, verified_at, profiles ( username )')
    .eq('verified', true)
    .order('verified_at', { ascending: false })
    .limit(10);

  const ROLE_LABELS: Record<string, string> = {
    govt_body: 'Govt',
    ngo: 'NGO',
    rwa: 'RWA',
    individual: 'Individual',
    media: 'Media',
    corporate: 'Corporate',
    school: 'School',
    other: 'Other',
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Admin — Stakeholder Verification</h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Visible to super admins, content admins and moderators.
      </p>

      {/* Pending */}
      <section className="mt-8">
        <h2 className="text-base font-semibold">
          Pending verification{pending?.length ? ` (${pending.length})` : ''}
        </h2>
        {pending && pending.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {pending.map((s: any) => {
              const profile = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
              const location = [s.district, s.state].filter(Boolean).join(', ');
              return (
                <li
                  key={s.id}
                  className="flex flex-col gap-3 rounded-xl border border-[rgb(var(--border))] p-4 sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{s.name}</span>
                      <span className="rounded-full bg-[rgb(var(--muted))] px-2 py-0.5 text-xs">
                        {ROLE_LABELS[s.role] ?? s.role}
                      </span>
                      {location && (
                        <span className="text-xs text-[rgb(var(--muted-foreground))]">
                          {location}
                        </span>
                      )}
                    </div>
                    {s.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[rgb(var(--muted-foreground))]">
                        {s.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
                      Added by {profile?.username ?? 'unknown'} ·{' '}
                      {new Date(s.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  {/* Verify form */}
                  <form
                    action={async () => {
                      'use server';
                      await verifyStakeholder({ id: s.id });
                    }}
                  >
                    <button
                      type="submit"
                      className="rounded-full bg-green-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-700"
                    >
                      Verify
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-[rgb(var(--muted-foreground))]">
            No stakeholders are waiting for verification.
          </p>
        )}
      </section>

      {/* Recently verified */}
      {recent && recent.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-base font-semibold">Recently verified</h2>
          <ul className="space-y-2">
            {recent.map((s: any) => (
              <li
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-[rgb(var(--border))] px-4 py-3 text-sm"
              >
                <span className="font-medium">{s.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[rgb(var(--muted-foreground))]">
                    {s.verified_at
                      ? new Date(s.verified_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })
                      : '—'}
                  </span>
                  {/* Unverify form */}
                  <form
                    action={async () => {
                      'use server';
                      await unverifyStakeholder({ id: s.id });
                    }}
                  >
                    <button
                      type="submit"
                      className="text-xs text-[rgb(var(--muted-foreground))] hover:text-red-500"
                    >
                      Unverify
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
