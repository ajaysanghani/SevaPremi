import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import type { TaxonomyEntry } from './_components/TaxonomyEntryRow';
import { TaxonomyList } from './_components/TaxonomyList';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Taxonomy queue',
  robots: { index: false, follow: false },
};

const KINDS = ['all', 'tag', 'category', 'locality'] as const;
type KindFilter = (typeof KINDS)[number];

const TAB_LABELS: Record<KindFilter, string> = {
  all: 'All',
  tag: 'Tags',
  category: 'Categories',
  locality: 'Localities',
};

export default async function AdminTaxonomyPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ kind?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/admin/taxonomy`);

  const { data: isEditorial } = await supabase.rpc('is_editorial');
  if (isEditorial !== true) redirect(`/${locale}`);

  const { kind } = await searchParams;
  const activeKind: KindFilter =
    kind && (KINDS as readonly string[]).includes(kind) ? (kind as KindFilter) : 'all';

  const admin = await createAdminClient();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [tagsRes, catsRes, locsRes] = await Promise.all([
    admin
      .from('tags')
      .select('id, canonical_tag, status, replaces_with, created_at, created_by')
      .eq('source', 'member')
      .gte('created_at', since)
      .order('created_at', { ascending: false }),
    admin
      .from('categories')
      .select(
        'id, label, slug, parent_id, created_at, created_by, parent:categories!parent_id(label)',
      )
      .eq('source', 'member')
      .gte('created_at', since)
      .order('created_at', { ascending: false }),
    admin
      .from('localities')
      .select(
        'id, name, slug, layer, parent_id, created_at, created_by, parent:localities!parent_id(name)',
      )
      .eq('source', 'member')
      .gte('created_at', since)
      .order('created_at', { ascending: false }),
  ]);

  // Batch-fetch creator usernames in a single query
  const creatorIds = [
    ...new Set(
      [
        ...(tagsRes.data ?? []).map((r) => r.created_by as string | null),
        ...(catsRes.data ?? []).map((r) => r.created_by as string | null),
        ...(locsRes.data ?? []).map((r) => r.created_by as string | null),
      ].filter((id): id is string => Boolean(id)),
    ),
  ];

  const usernameMap = new Map<string, string>();
  if (creatorIds.length > 0) {
    const { data: profiles } = await admin
      .from('profiles')
      .select('id, username')
      .in('id', creatorIds);
    for (const p of profiles ?? []) {
      usernameMap.set(p.id as string, p.username as string);
    }
  }

  const entries: TaxonomyEntry[] = [];

  for (const t of (tagsRes.data ?? []) as Record<string, unknown>[]) {
    entries.push({
      kind: 'tag',
      id: t.id as string,
      label: t.canonical_tag as string,
      slug: t.canonical_tag as string,
      parentLabel: null,
      createdByUsername: usernameMap.get(t.created_by as string) ?? null,
      createdAt: t.created_at as string,
      status: (t.status as string | null) ?? null,
      replacesWith: (t.replaces_with as string | null) ?? null,
    });
  }

  for (const c of (catsRes.data ?? []) as Record<string, unknown>[]) {
    const parentArr = c.parent as { label: string }[] | { label: string } | null;
    const parentLabel = Array.isArray(parentArr)
      ? (parentArr[0]?.label ?? null)
      : (parentArr?.label ?? null);
    entries.push({
      kind: 'category',
      id: c.id as string,
      label: c.label as string,
      slug: c.slug as string,
      parentLabel,
      createdByUsername: usernameMap.get(c.created_by as string) ?? null,
      createdAt: c.created_at as string,
    });
  }

  for (const l of (locsRes.data ?? []) as Record<string, unknown>[]) {
    const parentArr = l.parent as { name: string }[] | { name: string } | null;
    const parentName = Array.isArray(parentArr)
      ? (parentArr[0]?.name ?? null)
      : (parentArr?.name ?? null);
    entries.push({
      kind: 'locality',
      id: l.id as string,
      label: l.name as string,
      slug: l.slug as string,
      parentLabel: parentName,
      createdByUsername: usernameMap.get(l.created_by as string) ?? null,
      createdAt: l.created_at as string,
      layer: (l.layer as string | null) ?? null,
    });
  }

  entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const counts: Record<KindFilter, number> = {
    all: entries.length,
    tag: entries.filter((e) => e.kind === 'tag').length,
    category: entries.filter((e) => e.kind === 'category').length,
    locality: entries.filter((e) => e.kind === 'locality').length,
  };

  const filtered = activeKind === 'all' ? entries : entries.filter((e) => e.kind === activeKind);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Taxonomy queue</h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Member-added tags, categories, and localities from the last 30 days.
      </p>

      {/* Kind filter tabs */}
      <nav className="mt-6 flex flex-wrap gap-1" aria-label="Filter by kind">
        {KINDS.map((k) => (
          <Link
            key={k}
            href={(k === 'all' ? '/admin/taxonomy' : `/admin/taxonomy?kind=${k}`) as never}
            aria-current={activeKind === k ? 'page' : undefined}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              activeKind === k
                ? 'bg-[rgb(var(--foreground))] text-[rgb(var(--background))]'
                : 'text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--muted))]'
            }`}
          >
            {TAB_LABELS[k]}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                activeKind === k
                  ? 'bg-white/20 text-inherit'
                  : 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]'
              }`}
            >
              {counts[k]}
            </span>
          </Link>
        ))}
      </nav>

      {/* Entry list */}
      <div className="mt-4 rounded-xl border border-[rgb(var(--border))]">
        <TaxonomyList initialEntries={filtered} />
      </div>
    </div>
  );
}
