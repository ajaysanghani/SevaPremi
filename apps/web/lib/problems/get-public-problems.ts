import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/server';
import { tallyByKey } from './funnel';

// All public problems, fetched once and shared across every visitor and
// locale. Reads the v2 `content` model (type='problem') and re-maps each row
// into the legacy shape the /problems page consumes, so the page component is
// unchanged. The list filters, sorts, and counts this set in memory, so a
// cache hit costs zero DB round trips. Invalidated on write via the
// 'problems-list' tag (see problems/new/actions.ts); otherwise refreshed
// every 120s. Capped at 300 — revisit if the corpus outgrows that.
//
// NOTE: v2 `content` stores category as `category_id` (FK → categories), which
// the editorial seed does not yet populate, so category defaults to 'other'
// here (matching the homepage carousels). Follow-up: seed content.category_id
// and surface the real category slug via a categories join.
export const getPublicProblems = unstable_cache(
  async () => {
    const supabase = createPublicClient();

    // Three reads share one cache entry. The funnel counts (how many solution
    // templates / action circles each problem has) lean on RLS to scope
    // visibility: anon reads of solution_blueprint_details return only published
    // (workflow_state='active') rows, and anon reads of action_circle_problems
    // return links to public circles only. We group those link rows in memory
    // keyed by the problem's content id.
    const [problemsRes, solutionLinksRes, circleLinksRes] = await Promise.all([
      supabase
        .from('content')
        .select(
          `
        id, slug, created_at, tags_cache, is_editorial,
        like_count, verify_count, comment_count, share_count, view_count,
        content_i18n ( locale, title, body_md ),
        problem_details ( category, severity, status )
      `,
        )
        .eq('type', 'problem')
        .eq('visibility', 'public')
        .eq('moderation_state', 'visible')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(300),
      supabase
        .from('solution_blueprint_details')
        .select('inspired_by_content_id')
        .not('inspired_by_content_id', 'is', null),
      supabase.from('action_circle_problems').select('content_id'),
    ]);

    const data = problemsRes.data;

    const templateCounts = tallyByKey(
      (solutionLinksRes.data as any[]) ?? [],
      (link) => link.inspired_by_content_id as string | null,
    );
    const circleCounts = tallyByKey(
      (circleLinksRes.data as any[]) ?? [],
      (link) => link.content_id as string | null,
    );

    // Re-map content → the legacy `posts` row shape the page expects.
    return (data ?? []).map((row: any) => {
      const pd = Array.isArray(row.problem_details) ? row.problem_details[0] : row.problem_details;
      const i18n = ((row.content_i18n as any[]) ?? []).map((x) => ({
        locale: x.locale,
        title: x.title,
        body: x.body_md,
      }));
      return {
        id: row.id,
        slug: row.slug,
        created_at: row.created_at,
        tags: (row.tags_cache as string[]) ?? [],
        is_editorial: Boolean(row.is_editorial),
        like_count: row.like_count ?? 0,
        verify_count: row.verify_count ?? 0,
        comment_count: row.comment_count ?? 0,
        share_count: row.share_count ?? 0,
        view_count: row.view_count ?? 0,
        template_count: templateCounts.get(row.id) ?? 0,
        circle_count: circleCounts.get(row.id) ?? 0,
        post_i18n: i18n,
        problem_details: [
          {
            // problem_details.category restored (migration 20260601000002).
            category: pd?.category ?? 'other',
            severity: pd?.severity ?? 1,
            status: pd?.status ?? 'reported',
          },
        ],
        post_media: [] as Array<{ public_url: string; alt_text: string; position: number }>,
      };
    });
  },
  ['public-problems'],
  { tags: ['problems-list'], revalidate: 120 },
);
