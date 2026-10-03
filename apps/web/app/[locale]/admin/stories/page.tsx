import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { Link } from '@/i18n/routing';
import type { PersonaKey } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { ModerationButtons } from './_components/ModerationButtons';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Stories | SevaPremi',
  robots: { index: false, follow: false },
};

type Tab = 'pending' | 'published' | 'hidden';

const TABS: { id: Tab; label: string }[] = [
  { id: 'pending', label: 'Pending review' },
  { id: 'published', label: 'Published' },
  { id: 'hidden', label: 'Hidden' },
];

const STATE_BY_TAB: Record<Tab, string[]> = {
  pending: ['under_review'],
  published: ['visible'],
  hidden: ['hidden', 'removed'],
};

const STATE_BADGE: Record<string, string> = {
  under_review: 'bg-yellow-100 text-yellow-800',
  visible: 'bg-emerald-100 text-emerald-800',
  hidden: 'bg-gray-100 text-gray-600',
  removed: 'bg-red-100 text-red-700',
};

const KIND_LABEL: Record<string, string> = {
  success: 'Success',
  failure: 'Setback',
  interim: 'In progress',
};

export default async function AdminStoriesPage({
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

  const { data: roles } = await supabase
    .from('platform_roles')
    .select('role')
    .eq('user_id', user.id)
    .is('revoked_at', null)
    .in('role', ['super_admin', 'content_admin', 'moderator'])
    .limit(1);

  if (!roles || roles.length === 0) redirect(`/${locale}/dashboard`);

  const activeTab: Tab = (TABS.map((t) => t.id) as string[]).includes(rawTab ?? '')
    ? (rawTab as Tab)
    : 'pending';

  const { data: storyRows } = (await supabase
    .from('content')
    .select(
      `id, slug, created_at, updated_at, moderation_state,
       content_i18n ( locale, title ),
       story_details!story_details_content_id_fkey ( kind ),
       localities ( name ),
       categories ( label ),
       profiles ( username, full_name )`,
    )
    .eq('type', 'story')
    .in('moderation_state', STATE_BY_TAB[activeTab])
    .is('deleted_at', null)
    .order('created_at', { ascending: activeTab === 'pending' })) as any;

  const stories = ((storyRows ?? []) as any[]).map((row) => {
    const allI18n: any[] = Array.isArray(row.content_i18n)
      ? row.content_i18n
      : row.content_i18n
        ? [row.content_i18n]
        : [];
    const i18n = allI18n.find((x: any) => x.locale === 'en') ?? allI18n[0] ?? {};
    const sd = Array.isArray(row.story_details) ? row.story_details[0] : row.story_details;
    const loc = Array.isArray(row.localities) ? row.localities[0] : row.localities;
    const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories;
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id as string,
      slug: row.slug as string,
      title: (i18n.title as string) ?? '(untitled)',
      kind: (sd?.kind as string) ?? 'interim',
      moderationState: row.moderation_state as string,
      locality: (loc?.name as string | null) ?? null,
      category: (cat?.label as string | null) ?? null,
      author:
        (profile?.username as string | null) ??
        (profile?.full_name as string | null) ??
        'anonymous',
      submittedAt: row.created_at as string,
    };
  });

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Stories</h1>
        <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
          Moderate user-submitted stories before they appear publicly.
        </p>
      </header>

      {/* Tabs */}
      <nav
        aria-label="Story moderation tabs"
        className="mb-6 flex gap-1 border-b border-[rgb(var(--border))]"
      >
        {TABS.map((tab) => (
          <Link
            key={tab.id}
            href={`/admin/stories?tab=${tab.id}`}
            className={[
              'inline-block rounded-t px-4 py-2 text-sm font-medium transition-colors',
              activeTab === tab.id
                ? 'border-b-2 border-[rgb(var(--brand-600))] text-[rgb(var(--brand-700))]'
                : 'text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]',
            ].join(' ')}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            {tab.label}
            {activeTab === tab.id && stories.length > 0 && (
              <span className="ml-2 rounded-full bg-[rgb(var(--muted))] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[rgb(var(--muted-foreground))]">
                {stories.length}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {stories.length === 0 ? (
        <p className="text-sm text-[rgb(var(--muted-foreground))]">
          {activeTab === 'pending'
            ? 'No stories awaiting review.'
            : activeTab === 'published'
              ? 'No published stories yet.'
              : 'Nothing hidden.'}
        </p>
      ) : (
        <ul className="divide-y divide-[rgb(var(--border))]">
          {stories.map((story) => {
            const date = new Date(story.submittedAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            return (
              <li key={story.id} className="py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATE_BADGE[story.moderationState] ?? 'bg-gray-100 text-gray-600'}`}
                      >
                        {story.moderationState.replaceAll('_', ' ')}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {KIND_LABEL[story.kind] ?? story.kind}
                      </span>
                      {story.category && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600">
                          {story.category}
                        </span>
                      )}
                    </div>

                    {story.moderationState === 'visible' ? (
                      <Link
                        href={`/stories/${story.slug}`}
                        className="mt-1.5 block text-sm font-semibold text-[rgb(var(--foreground))] hover:text-[rgb(var(--brand-700))]"
                      >
                        {story.title}
                      </Link>
                    ) : (
                      <p className="mt-1.5 text-sm font-semibold text-[rgb(var(--foreground))]">
                        {story.title}
                      </p>
                    )}

                    <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
                      by {story.author}
                      {story.locality && (
                        <span className="before:mx-1.5 before:content-['·']">{story.locality}</span>
                      )}
                      <span className="before:mx-1.5 before:content-['·']">{date}</span>
                    </p>
                  </div>

                  <div className="shrink-0">
                    <ModerationButtons contentId={story.id} currentState={story.moderationState} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
