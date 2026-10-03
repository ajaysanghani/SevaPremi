import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Members',
  robots: { index: false, follow: false },
};

export default async function AdminMembersPage({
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
  if (!user) redirect(`/${locale}/login?next=/${locale}/admin/members`);

  const { data: isEditorial } = await supabase.rpc('is_editorial');
  if (isEditorial !== true) redirect(`/${locale}`);

  // Counts + persona defs + recent members + persona_counts view — all in parallel.
  const [totalCountRes, listedCountRes, personaDefsRes, recentMembersRes, personaCountsRes] =
    await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('members_directory').select('id', { count: 'exact', head: true }),
      supabase
        .from('persona_definitions')
        .select('slug, label')
        .eq('applies_to', 'individual')
        .eq('is_active', true)
        .order('sort_order'),
      supabase
        .from('profiles')
        .select('id, username, display_name, personas, created_at')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('persona_counts').select('persona, member_count'),
    ]);

  const totalCount = totalCountRes.count ?? 0;
  const listedCount = listedCountRes.count ?? 0;
  const hiddenCount = Math.max(0, totalCount - listedCount);
  const personaDefs = personaDefsRes.data ?? [];
  const members = recentMembersRes.data;

  // persona_counts view (ADR 009 D5) — single aggregate query replaces N parallel counts.
  const countsMap = new Map(
    (personaCountsRes.data ?? []).map((r) => [
      r.persona as string,
      Number(r.member_count as number),
    ]),
  );
  const personaBreakdown = personaDefs.map((d) => ({
    slug: d.slug as string,
    label: d.label as string,
    count: countsMap.get(d.slug as string) ?? 0,
  }));

  const stats = [
    { label: 'Total members', value: totalCount },
    { label: 'Listed in directory', value: listedCount },
    { label: 'Hidden / private', value: hiddenCount },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Members</h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Overview of members and member types. Open any profile to edit it inline.
      </p>

      {/* Stat cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
              {s.label}
            </p>
            <p className="mt-1 text-2xl font-bold">{s.value.toLocaleString('en-IN')}</p>
          </div>
        ))}
      </div>

      {/* Member-type breakdown */}
      <section className="mt-8" aria-labelledby="types-heading">
        <h2 id="types-heading" className="mb-3 text-sm font-semibold">
          By member type
        </h2>
        <ul className="flex flex-wrap gap-2">
          {personaBreakdown.map((p) => (
            <li
              key={p.slug}
              className="inline-flex items-center gap-2 rounded-full bg-[rgb(var(--muted))] px-3 py-1 text-sm"
            >
              <span className="font-medium">{p.label}</span>
              <span className="text-[rgb(var(--muted-foreground))]">{p.count}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Recent members */}
      <section className="mt-8" aria-labelledby="recent-heading">
        <h2 id="recent-heading" className="mb-3 text-sm font-semibold">
          Recent members
        </h2>
        <ul className="divide-y divide-[rgb(var(--border))] rounded-xl border border-[rgb(var(--border))]">
          {(members ?? []).map((m) => (
            <li key={m.id as string} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {(m.display_name as string | null) ?? (m.username as string)}
                </p>
                <p className="truncate text-xs text-[rgb(var(--muted-foreground))]">
                  @{m.username as string} · {((m.personas as string[] | null) ?? []).join(', ')}
                </p>
              </div>
              <Link
                href={`/u/${m.username as string}` as never}
                className="text-brand-700 shrink-0 text-sm font-medium hover:underline"
              >
                View / edit →
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
