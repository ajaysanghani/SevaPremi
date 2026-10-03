import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isContentAdmin, isSuperAdmin } from '@/lib/auth/roles';
import type { PersonaKey } from '@sevapremi/validators';
import { BlueprintSectionEditor } from './BlueprintSectionEditor';
import { ProblemLinksEditor } from './ProblemLinksEditor';

// Author/editorial-only authoring surface — never indexed.
export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert'];

export const metadata: Metadata = {
  title: 'Edit Blueprint · SevaPremi',
  robots: { index: false, follow: false },
};

type InitialSection = { body_md: string; status: string; data: Record<string, unknown> };

export default async function EditBlueprintPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/solution-blueprints/${slug}/edit`);

  const { data: content } = await supabase
    .from('content')
    .select('id, author_id, content_i18n ( locale, title )')
    .eq('slug', slug)
    .eq('type', 'solution_blueprint')
    .maybeSingle();
  if (!content) notFound();

  // Gate mirrors blueprint_sections RLS: parent-content author OR editorial.
  const isAuthor = content.author_id === user.id;
  const canEdit =
    isAuthor ||
    (await isContentAdmin(supabase, user.id)) ||
    (await isSuperAdmin(supabase, user.id));
  if (!canEdit) notFound();

  const { data: sectionRows } = await supabase
    .from('blueprint_sections')
    .select('section_key, body_md, status, data')
    .eq('blueprint_content_id', content.id);

  const initial: Record<string, InitialSection> = {};
  for (const raw of (sectionRows ?? []) as Array<Record<string, unknown>>) {
    const key = raw.section_key as string | null;
    if (!key) continue;
    initial[key] = {
      body_md: (raw.body_md as string) ?? '',
      status: (raw.status as string) ?? 'needs_input',
      data: (raw.data as Record<string, unknown>) ?? {},
    };
  }

  const i18nRaw = (content as { content_i18n?: unknown }).content_i18n;
  const i18nList = (Array.isArray(i18nRaw) ? i18nRaw : i18nRaw ? [i18nRaw] : []) as Array<{
    locale: string;
    title: string;
  }>;
  const title =
    (
      i18nList.find((x) => x.locale === locale) ??
      i18nList.find((x) => x.locale === 'en') ??
      i18nList[0]
    )?.title ?? slug;

  // P3.13 Slice 5 — problems already linked to this blueprint (curation list).
  const { data: linkRows } = await supabase
    .from('problem_solution_blueprints')
    .select('problem_content_id, role, position')
    .eq('blueprint_content_id', content.id)
    .order('position', { ascending: true });
  const linkedIds = ((linkRows ?? []) as Array<{ problem_content_id: string; role: string }>).map(
    (r) => r.problem_content_id,
  );
  type LinkedProblem = { problemContentId: string; slug: string; title: string; role: string };
  let linkedProblems: LinkedProblem[] = [];
  if (linkedIds.length > 0) {
    const { data: probs } = await supabase
      .from('content')
      .select('id, slug, content_i18n ( locale, title )')
      .in('id', linkedIds)
      .eq('type', 'problem');
    const byId = new Map<string, { slug: string; title: string }>();
    for (const p of (probs ?? []) as Array<Record<string, unknown>>) {
      const i18n = (p.content_i18n as Array<{ locale: string; title: string }>) ?? [];
      const t =
        (i18n.find((x) => x.locale === locale) ?? i18n.find((x) => x.locale === 'en') ?? i18n[0])
          ?.title ?? (p.slug as string);
      byId.set(p.id as string, { slug: p.slug as string, title: t });
    }
    linkedProblems = ((linkRows ?? []) as Array<{ problem_content_id: string; role: string }>)
      .map((l): LinkedProblem | null => {
        const p = byId.get(l.problem_content_id);
        return p
          ? { problemContentId: l.problem_content_id, slug: p.slug, title: p.title, role: l.role }
          : null;
      })
      .filter((x): x is LinkedProblem => x !== null);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href={`/solution-blueprints/${slug}` as never}
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-900 hover:underline"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to blueprint
        </Link>
      </nav>
      <h1 className="text-sevapremi-ink mb-1 text-2xl font-semibold">Edit sections</h1>
      <p className="mb-8 text-sm text-gray-500">
        {title} — fill the 18-section blueprint outline. Strategy sections are a free preview;
        Execution toolkits are premium. Each section saves on its own.
      </p>
      <BlueprintSectionEditor
        blueprintContentId={content.id as string}
        slug={slug}
        locale={locale}
        initial={initial}
      />
      <ProblemLinksEditor
        blueprintContentId={content.id as string}
        blueprintSlug={slug}
        locale={locale}
        initial={linkedProblems}
      />
    </div>
  );
}
