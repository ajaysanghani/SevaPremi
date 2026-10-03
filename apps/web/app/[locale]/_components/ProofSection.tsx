import { getTranslations } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { EntityMiniCard, SectionHeader, type MemberCardData } from '@sevapremi/ui';
import { createPublicClient } from '@/lib/supabase/server';
import { HomeCarouselCard } from './HomeCarouselCard';
import { HomeCarouselRail } from './HomeCarouselClient';
import { getCarouselStatLabels, SeeAllLink } from './home-shared';
import type { StoryCard } from '@/lib/home-carousels';

const HEADING_ID = 'carousel-stories-heading';
const MEMBERS_HEADING_ID = 'home-members-heading';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase() || '?';
}

async function fetchMembers(): Promise<MemberCardData[]> {
  const supabase = createPublicClient();

  // members_directory honours privacy_searchable — only opted-in members shown.
  const { data: profiles } = await supabase
    .from('members_directory')
    .select('id, username, display_name, avatar_url, default_persona, primary_locality_id')
    .neq('username', 'editorial')
    .order('created_at', { ascending: false })
    .limit(4);

  // A profile without a username has no public route — skip it.
  const routable = (profiles ?? []).filter((p) => (p.username as string | null) !== null);
  if (routable.length === 0) return [];

  const localityIds = [
    ...new Set(
      routable
        .map((p) => p.primary_locality_id as string | null)
        .filter((id): id is string => id !== null),
    ),
  ];
  const localityNameMap = new Map<string, string>();
  if (localityIds.length > 0) {
    const { data: locs } = await supabase
      .from('localities')
      .select('id, name')
      .in('id', localityIds);
    for (const loc of locs ?? []) {
      localityNameMap.set(loc.id as string, loc.name as string);
    }
  }

  return routable.map((p) => {
    const name = (p.display_name as string | null) ?? (p.username as string);
    return {
      id: p.id as string,
      slug: p.username as string,
      displayName: name,
      initials: initialsOf(name),
      // Every member holds the default persona — never render a bare name (§6.1).
      primaryPersona: (p.default_persona as string | null) ?? 'sevapremi',
      localityName: localityNameMap.get(p.primary_locality_id as string) ?? null,
    };
  });
}

/**
 * "Proof" — khadi band 2 of 2 (§5.1): outcome stories with success/failure
 * chips, plus one row of member mini-cards (avatar, name, persona chip,
 * locality) so the Trust layer is visible (§5.2) without its own band.
 */
export async function ProofSection({ stories, locale }: { stories: StoryCard[]; locale: string }) {
  const members = await fetchMembers();
  const showStories = stories.length >= 3;

  if (!showStories && members.length === 0) return null;

  const t = await getTranslations({ locale, namespace: 'homeV3.carousels.stories' });
  const tCarousel = await getTranslations({ locale, namespace: 'homeV3.carousel' });
  const tMembers = await getTranslations({ locale, namespace: 'homeV3.members' });
  const tPersona = await getTranslations({ locale, namespace: 'profile.personaNames' });
  const labels = await getCarouselStatLabels(locale);

  const storyCards = stories.map((card, i) => (
    <HomeCarouselCard
      key={card.id}
      kind="story"
      card={card}
      index={i}
      locale={locale}
      ctaLabel=""
      labels={labels}
    />
  ));

  return (
    <section
      aria-labelledby={showStories ? HEADING_ID : MEMBERS_HEADING_ID}
      className="bg-surface-sunken overflow-x-hidden px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {showStories && (
          <>
            <SectionHeader
              tone="success"
              headingId={HEADING_ID}
              title={t('title')}
              subtitle={t('subtitle')}
              action={<SeeAllLink href="/stories" label={t('browseAll')} />}
            />

            {stories.length >= 4 ? (
              <HomeCarouselRail
                kind="story"
                locale={locale}
                listLabelledBy={HEADING_ID}
                prevLabel={`${tCarousel('prev')} Stories`}
                nextLabel={`${tCarousel('next')} Stories`}
              >
                {storyCards}
              </HomeCarouselRail>
            ) : (
              <ul
                role="list"
                aria-labelledby={HEADING_ID}
                className="grid gap-4 sm:grid-cols-3 [&>li]:w-auto"
              >
                {storyCards}
              </ul>
            )}
          </>
        )}

        {members.length > 0 && (
          <div className={showStories ? 'mt-10' : ''}>
            <div className="mb-4 flex items-center gap-2.5">
              <h3 id={MEMBERS_HEADING_ID} className="text-subhead text-ink font-semibold">
                {tMembers('title')}
              </h3>
              <div className="ml-auto shrink-0 pl-4">
                <SeeAllLink href="/members" label={tMembers('seeAll')} />
              </div>
            </div>
            <ul
              role="list"
              aria-labelledby={MEMBERS_HEADING_ID}
              className="flex gap-4 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden"
            >
              {members.map((m) => (
                <li key={m.id} className="w-[260px] shrink-0 lg:w-auto">
                  <EntityMiniCard
                    variant="member"
                    href={`/${locale}/u/${m.slug}`}
                    data={{
                      ...m,
                      primaryPersona:
                        m.primaryPersona &&
                        (PERSONA_KEYS as readonly string[]).includes(m.primaryPersona)
                          ? tPersona(m.primaryPersona as never)
                          : m.primaryPersona,
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
