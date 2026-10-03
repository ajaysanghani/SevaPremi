import type { Metadata } from 'next';
import type { PersonaKey, ProblemCategory, ApplicableLocalityType } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { track } from '@sevapremi/analytics';
import { createClient } from '@/lib/supabase/server';
import { getProblemRefById } from '@/lib/problems/get-problem-ref';
import { SolutionBlueprintForm } from './SolutionBlueprintForm';

// Authoring a Solution Blueprint is open to every signed-in member; drafts go
// through verification before they publish. (Previously leader/expert/influencer.)
export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert', 'influencer'];

export const metadata: Metadata = {
  title: 'Author a Solution Blueprint',
  // Author surface is not part of the public crawl set — `robots: noindex`
  // matches the convention used by /inspiration/new.
  robots: { index: false, follow: false },
};

export type InspirationPrefill = {
  postId: string;
  title: string;
  applicableCategories: ProblemCategory[];
  applicableLocalityTypes: ApplicableLocalityType[];
};

export default async function NewSolutionBlueprintPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ from_inspiration?: string; from_problem?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/solution-blueprints/new`);
  }

  const { from_inspiration, from_problem } = await searchParams;

  // Resolve from_inspiration to a full prefill payload (PR 6). We only
  // accept verified, publicly-visible inspirations as the inspired-by
  // source. The post_id matches the FK on solution_blueprint_details.inspired_by_post_id.
  let prefill: InspirationPrefill | null = null;
  if (from_inspiration) {
    const { data: inspirationRow } = await supabase
      .from('content')
      .select(
        `
        id, type, visibility, moderation_state,
        post_i18n:content_i18n ( locale, title, body:body_md ),
        inspiration_details ( verification_status:workflow_state )
      `,
      )
      .eq('id', from_inspiration)
      .eq('type', 'inspiration')
      .single();

    const detail = inspirationRow
      ? Array.isArray(inspirationRow.inspiration_details)
        ? inspirationRow.inspiration_details[0]
        : inspirationRow.inspiration_details
      : null;

    if (
      inspirationRow &&
      inspirationRow.visibility === 'public' &&
      inspirationRow.moderation_state === 'visible' &&
      detail &&
      (detail as { verification_status?: string }).verification_status === 'active'
    ) {
      const i18nList = Array.isArray(inspirationRow.post_i18n)
        ? (inspirationRow.post_i18n as Array<{ locale: string; title: string; body: string }>)
        : inspirationRow.post_i18n
          ? [inspirationRow.post_i18n as { locale: string; title: string; body: string }]
          : [];
      const i18n = i18nList.find((x) => x.locale === locale) ??
        i18nList.find((x) => x.locale === 'en') ??
        i18nList[0] ?? { title: '', body: '' };

      prefill = {
        postId: inspirationRow.id as string,
        title: i18n.title ?? '',
        applicableCategories:
          (detail as { applicable_categories?: ProblemCategory[] }).applicable_categories ?? [],
        applicableLocalityTypes:
          (detail as { applicable_locality_types?: ApplicableLocalityType[] })
            .applicable_locality_types ?? [],
      };

      // PostHog: inspiration_to_template_started. Server-side fire on
      // page load (not on click) so we capture the journey even when
      // the user lands here from a copied URL or refresh.
      void track({
        event: 'inspiration_to_template_started',
        locale,
        entity_type: 'inspiration',
        entity_id: inspirationRow.id as string,
        stage: 'solution_authored',
        viewer_personas: [],
      });
    }
  }

  // Arriving from a problem (?from_problem=<id>): seed the inspired-by link so
  // the new template is attributed to that problem. inspired_by_content_id is
  // generic over content, so a problem id is valid here. The author still writes
  // the methodology (hard rule 3). from_inspiration takes precedence if both set.
  if (!prefill && from_problem) {
    const ref = await getProblemRefById(from_problem, locale);
    if (ref) {
      prefill = {
        postId: ref.id,
        title: ref.title,
        applicableCategories: [],
        applicableLocalityTypes: [],
      };
    }
  }

  return <SolutionBlueprintForm locale={locale} prefill={prefill} />;
}
