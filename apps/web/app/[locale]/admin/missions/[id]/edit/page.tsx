import type { Metadata } from 'next';
import { redirect, notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Flame, ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { TemplateCurationForm, type TemplateRow } from '../../_components/TemplateCurationForm';

export const metadata: Metadata = {
  title: 'Edit Mission Templates | SevaPremi Admin',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export const personas = ['leader', 'expert'] as const;

type ContentI18nRow = { locale: string; title: string };
type ContentRow = { id: string; slug: string; content_i18n: ContentI18nRow[] };

function resolveTitle(row: ContentRow): string {
  const i18n = row.content_i18n ?? [];
  return (i18n.find((x) => x.locale === 'en') ?? i18n[0])?.title ?? row.slug;
}

export default async function MissionEditTemplatesPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id: missionId } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  // Fetch the mission — gate to owner or admin.
  const { data: mission } = await supabase
    .from('missions')
    .select('id, slug, name, status, owner_profile_id, created_by, primary_solution_blueprint_id')
    .eq('id', missionId)
    .is('deleted_at', null)
    .maybeSingle();

  if (!mission) notFound();

  const isOwner = mission.owner_profile_id === user.id || mission.created_by === user.id;

  const { data: roles } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', user.id)
    .is('revoked_at', null)
    .in('role', ['super_admin', 'content_admin', 'moderator'])
    .limit(1);
  const isAdmin = (roles ?? []).length > 0;

  if (!isOwner && !isAdmin) redirect(`/${locale}/admin/missions`);

  // Fetch attached templates.
  const { data: templateRows } = await supabase
    .from('mission_solution_blueprints')
    .select('content_id, role, position')
    .eq('mission_id', missionId)
    .order('position', { ascending: true });

  const attachedContentIds = (templateRows ?? []).map((r) => r.content_id as string);

  // Resolve titles for attached templates.
  let contentRows: ContentRow[] = [];
  if (attachedContentIds.length > 0) {
    const { data } = await supabase
      .from('content')
      .select('id, slug, content_i18n(locale, title)')
      .in('id', attachedContentIds);
    contentRows = (data ?? []) as ContentRow[];
  }

  const titleMap = new Map<string, { slug: string; title: string }>(
    contentRows.map((r) => [r.id, { slug: r.slug, title: resolveTitle(r) }]),
  );

  const templates: TemplateRow[] = (templateRows ?? []).map((t) => {
    const info = titleMap.get(t.content_id as string);
    return {
      content_id: t.content_id as string,
      content_slug: info?.slug ?? '',
      title: info?.title ?? (t.content_id as string).slice(0, 8) + '…',
      role: t.role as string,
      position: t.position as number,
    };
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {/* Back link */}
      <Link
        href="/admin/missions"
        className="inline-flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Admin Missions
      </Link>

      <header className="mt-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
          <Flame size={13} aria-hidden="true" />
          Mission · Templates
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">{mission.name as string}</h1>
        <p className="mt-0.5 text-sm text-[rgb(var(--muted-foreground))]">
          Attach, detach, and reorder Solution Blueprints for this Mission. Mark one as
          &ldquo;Primary&rdquo; to highlight it on the public page.
        </p>
      </header>

      <div className="mt-8">
        <TemplateCurationForm
          missionId={mission.id as string}
          missionSlug={mission.slug as string}
          templates={templates}
          primaryTemplateId={(mission.primary_solution_blueprint_id as string | null) ?? null}
        />
      </div>

      <div className="mt-10 border-t border-[rgb(var(--border))] pt-6">
        <Link
          href={`/missions/${mission.slug as string}` as never}
          className="text-sm text-[rgb(var(--brand-600))] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
        >
          View public mission page →
        </Link>
      </div>
    </div>
  );
}
