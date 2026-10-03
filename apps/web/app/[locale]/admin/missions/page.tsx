import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { Flame, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { PersonaKey } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { StatusMoveForm } from './_components/StatusMoveForm';
import { CircleLinkForm } from './_components/CircleLinkForm';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Missions | SevaPremi',
  robots: { index: false, follow: false },
  alternates: { canonical: '/admin/missions' },
};

type Tab = 'active' | 'pending' | 'stalled' | 'closed' | 'replications';

const TABS: { id: Tab; label: string }[] = [
  { id: 'pending', label: 'Pending' },
  { id: 'active', label: 'Active' },
  { id: 'stalled', label: 'Stalled' },
  { id: 'closed', label: 'Closed' },
  { id: 'replications', label: 'Replications' },
];

const STATUS_BY_TAB: Record<Tab, string[]> = {
  pending: ['draft'],
  active: ['active'],
  stalled: ['stalled'],
  closed: ['completed', 'archived'],
  replications: [],
};

const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-yellow-100 text-yellow-800',
  active: 'bg-emerald-100 text-emerald-800',
  stalled: 'bg-amber-100 text-amber-800',
  completed: 'bg-gray-100 text-gray-700',
  archived: 'bg-gray-100 text-gray-500',
};

// Status transitions allowed per current status
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ['active', 'archived'],
  active: ['stalled', 'completed', 'archived'],
  stalled: ['active', 'completed', 'archived'],
  completed: ['archived'],
  archived: [],
};

export default async function AdminMissionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { locale } = await params;
  const { tab: rawTab } = await searchParams;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  // Gate: platform admin OR SevaLeader (owns at least one mission)
  const { data: roles } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', user.id)
    .is('revoked_at', null)
    .in('role', ['super_admin', 'content_admin', 'moderator'])
    .limit(1);

  const isAdmin = (roles ?? []).length > 0;

  if (!isAdmin) {
    // SevaLeaders can manage their own missions — let them see the page but scope to their rows.
    const { count } = await supabase
      .from('missions')
      .select('id', { count: 'exact', head: true })
      .or(`owner_profile_id.eq.${user.id},created_by.eq.${user.id}`);
    if (!count) redirect(`/${locale}/missions`);
  }

  const activeTab: Tab = (rawTab as Tab | undefined) ?? 'pending';
  const validTab = TABS.some((t) => t.id === activeTab) ? activeTab : 'pending';

  // Query missions for the active tab
  let missionsQuery = supabase
    .from('missions')
    .select(
      'id, slug, name, status, scope_layer, initiator_kind, created_at, owner_profile_id, created_by, replicated_from_mission_id',
    )
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(100);

  if (!isAdmin) {
    missionsQuery = missionsQuery.or(`owner_profile_id.eq.${user.id},created_by.eq.${user.id}`);
  }

  if (validTab === 'replications') {
    missionsQuery = missionsQuery.not('replicated_from_mission_id', 'is', null);
  } else {
    const statuses = STATUS_BY_TAB[validTab];
    if (statuses.length === 1) {
      missionsQuery = missionsQuery.eq('status', statuses[0]!);
    } else if (statuses.length > 1) {
      missionsQuery = missionsQuery.in('status', statuses);
    }
  }

  const { data: missions } = await missionsQuery;
  const rows = missions ?? [];

  // For the circle-link form: fetch unlinked circles owned by this user (or all if admin)
  let circlesQuery = supabase
    .from('action_circles')
    .select('id, slug, name, mission_id, status')
    .is('deleted_at', null)
    .order('name')
    .limit(200);

  if (!isAdmin) {
    circlesQuery = circlesQuery.eq('created_by', user.id);
  }

  const { data: circles } = await circlesQuery;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
            <Flame size={13} aria-hidden="true" />
            Admin
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Missions</h1>
        </div>
        <Link
          href="/missions/create"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
        >
          Propose a Mission
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </header>

      {/* ── Tabs ── */}
      <nav
        aria-label="Mission tabs"
        className="flex gap-1 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] p-1"
      >
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/missions?tab=${t.id}` as never}
            aria-current={validTab === t.id ? 'page' : undefined}
            className={[
              'flex-1 rounded-lg px-3 py-2 text-center text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
              validTab === t.id
                ? 'bg-white text-[rgb(var(--foreground))] shadow-sm'
                : 'text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]',
            ].join(' ')}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {/* ── Mission list ── */}
      <section className="mt-6" aria-labelledby="missions-table-heading">
        <h2 id="missions-table-heading" className="sr-only">
          {TABS.find((t) => t.id === validTab)?.label} missions
        </h2>

        {rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-8 text-center">
            <p className="text-sm text-[rgb(var(--muted-foreground))]">
              No missions in this category yet.
            </p>
          </div>
        ) : (
          <ul className="space-y-3" role="list">
            {rows.map((m) => {
              const transitions = ALLOWED_TRANSITIONS[m.status as string] ?? [];
              const isOwner = m.owner_profile_id === user.id || m.created_by === user.id;
              const canAct = isOwner || isAdmin;

              return (
                <li
                  key={m.id}
                  className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={[
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                            STATUS_BADGE[m.status as string] ?? 'bg-gray-100 text-gray-600',
                          ].join(' ')}
                        >
                          {m.status}
                        </span>
                        {m.scope_layer && (
                          <span className="rounded-full bg-[rgb(var(--brand-50))] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[rgb(var(--brand-700))]">
                            {m.scope_layer}
                          </span>
                        )}
                        {m.replicated_from_mission_id && (
                          <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                            Replication
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-baseline gap-3">
                        <Link
                          href={`/missions/${m.slug}` as never}
                          className="truncate text-sm font-semibold hover:underline"
                        >
                          {m.name}
                        </Link>
                        <Link
                          href={`/admin/missions/${m.id}/edit` as never}
                          className="text-xs text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                        >
                          Manage templates →
                        </Link>
                      </div>
                      <p className="mt-0.5 text-xs text-[rgb(var(--muted-foreground))]">
                        {new Date(m.created_at as string).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    {/* Status transition buttons */}
                    {canAct && transitions.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {transitions.map((toStatus) => (
                          <StatusMoveForm
                            key={toStatus}
                            missionId={m.id as string}
                            currentStatus={m.status as string}
                            toStatus={toStatus}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ── Circle link panel ── */}
      {(circles ?? []).length > 0 && (
        <section className="mt-10" aria-labelledby="circle-link-heading">
          <h2 id="circle-link-heading" className="mb-3 text-base font-semibold tracking-tight">
            Link / unlink Action Circles
          </h2>
          <p className="mb-4 text-sm text-[rgb(var(--muted-foreground))]">
            Assign an Action Circle to a Mission so it appears under that Mission&apos;s page. Set
            the Mission to &quot;none&quot; to unlink.
          </p>
          <CircleLinkForm
            circles={
              (circles ?? []) as {
                id: string;
                name: string;
                slug: string;
                mission_id: string | null;
                status: string;
              }[]
            }
            missions={rows.map((m) => ({ id: m.id as string, name: m.name as string }))}
          />
        </section>
      )}
    </div>
  );
}
