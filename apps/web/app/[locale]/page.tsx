import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { CONTACT_EMAIL, WHATSAPP_CONTACT_DISPLAY } from '@/lib/constants';
import { getHomeCarouselData } from '@/lib/home-carousels';
import { getHomeSolvers } from '@/lib/home-solvers';
import { getLocationTierShowcase } from '@/lib/location-tier-showcase';
import { seededShuffle } from '@/lib/seed-prng';
import { createPublicClient } from '@/lib/supabase/server';
import { type BlueprintCardData } from '@/components/blueprint-card';
import { MarketplaceRail } from './_components/MarketplaceRail';
import { SolversRail } from './_components/SolversRail';
import { WaysToParticipate } from './_components/WaysToParticipate';
import { HeroCycle } from './_components/HeroCycle';
import { LoopStrip } from './_components/LoopStrip';
import { FeaturedSolution } from './_components/FeaturedSolution';
import { SolverMandala } from './_components/SolverMandala';
import { EcosystemBanner } from './_components/EcosystemBanner';
import { LocationTierShowcase } from './_components/LocationTierShowcase';
import { NearYouSection } from './_components/NearYouSection';
import { ProblemsPulse } from './_components/ProblemsPulse';
import { ProofSection } from './_components/ProofSection';
import { EmptyHomeFallback } from './_components/EmptyHomeFallback';
import { WhatsappBlock } from './_components/WhatsappBlock';
import { HomeViewedTracker } from './_components/HomeViewedTracker';

export const revalidate = 1800;

// The home page serves every persona — the hero + sections route each
// visitor to the right next step. (CLAUDE.md hard rule 11.)
export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const canonical = locale === 'en' ? '/' : `/${locale}`;

  return {
    alternates: {
      canonical,
      languages: {
        'en-IN': '/',
        'x-default': '/',
      },
    },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const {
    problems: rawProblems,
    events: rawEvents,
    stories: rawStories,
  } = await getHomeCarouselData(locale);

  const locationTierCards = await getLocationTierShowcase();

  // ISR-stable seed: same value for the entire 30-min window.
  const seed = Math.floor(Date.now() / 1_800_000);

  const problems = seededShuffle(rawProblems, seed).slice(0, 12);
  const stories = seededShuffle(rawStories, seed + 2).slice(0, 12);
  // Events stay soonest-first — don't shuffle.
  const events = rawEvents.slice(0, 12);

  // Featured marketplace blueprints — most-applied first (ISR-cached, anon-readable).
  // Public (cookieless) client so the home page stays statically ISR-rendered.
  const supabase = createPublicClient();
  const { data: bpRows } = await supabase
    .from('blueprint_card_view')
    .select(
      'slug, title, tagline, author_username, is_verified, action_circle_count, adopted_count, pricing_mode, price_paise',
    )
    .eq('workflow_state', 'active')
    .order('action_circle_count', { ascending: false })
    .order('adopted_count', { ascending: false })
    .limit(3);
  const featuredBlueprints: BlueprintCardData[] = (
    (bpRows ?? []) as Array<Record<string, unknown>>
  ).map((r) => ({
    slug: r.slug as string,
    title: (r.title as string | null) ?? (r.slug as string),
    tagline: (r.tagline as string | null) ?? null,
    authorUsername: (r.author_username as string | null) ?? null,
    isVerified: Boolean(r.is_verified),
    actionCircleCount: (r.action_circle_count as number | null) ?? 0,
    adoptedCount: (r.adopted_count as number | null) ?? 0,
    pricingMode: (r.pricing_mode as BlueprintCardData['pricingMode']) ?? null,
    pricePaise: (r.price_paise as number | null) ?? null,
  }));

  // Faces for the solvers rail — a blend of listed experts + innovators (ISR-safe).
  const solvers = await getHomeSolvers(6);

  // Near-you takes the head of each list; pulse/proof continue past it so a
  // card never appears twice on the page.
  const nearYouCount = Math.min(events.length, 2) + Math.min(problems.length, 2) + (stories.length > 0 ? 1 : 0); // prettier-ignore
  const hasNearYou = nearYouCount >= 4;
  const pulseProblems = hasNearYou ? problems.slice(2) : problems;
  const proofStories = hasNearYou ? stories.slice(1) : stories;

  const showAnySection = hasNearYou || pulseProblems.length >= 3 || proofStories.length >= 3;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';
  // Default locale is unprefixed everywhere else (canonicals, sitemap) — keep
  // the SearchAction target on the same canonical URL shape.
  const localePrefix = locale === 'en' ? '' : `/${locale}`;
  // Organization + WebSite in one @graph: the canonical brand node that search
  // engines and AI answer engines resolve, publisher-linked from the site node.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${appUrl}/#organization`,
        name: 'SevaPremi',
        url: appUrl,
        logo: {
          '@type': 'ImageObject',
          url: `${appUrl}/brand/sevapremi-logo.png`,
          width: 1052,
          height: 316,
        },
        description:
          'SevaPremi unites citizens, change leaders, experts, NGOs, government and businesses to solve local problems across India — co-create a solution once, replicate it anywhere.',
        email: CONTACT_EMAIL,
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: CONTACT_EMAIL,
          telephone: WHATSAPP_CONTACT_DISPLAY,
        },
        areaServed: { '@type': 'Country', name: 'India' },
      },
      {
        '@type': 'WebSite',
        '@id': `${appUrl}/#website`,
        name: 'SevaPremi',
        url: appUrl,
        inLanguage: 'en-IN',
        publisher: { '@id': `${appUrl}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${appUrl}${localePrefix}/problems?q={query}`,
          'query-input': 'required name=query',
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <HomeViewedTracker locale={locale} />

      <HeroCycle locale={locale} />

      <LoopStrip locale={locale} />

      <FeaturedSolution locale={locale} />

      <SolverMandala locale={locale} />

      <MarketplaceRail blueprints={featuredBlueprints} />

      <SolversRail solvers={solvers} locale={locale} />

      <WaysToParticipate locale={locale} />

      <LocationTierShowcase cards={locationTierCards} locale={locale} />

      {hasNearYou && (
        <NearYouSection events={events} problems={problems} stories={stories} locale={locale} />
      )}

      {/* Count omitted at the fetch limit — never understate "See all (N)". */}
      <ProblemsPulse
        items={pulseProblems}
        totalCount={rawProblems.length < 30 ? rawProblems.length : undefined}
        locale={locale}
      />

      <ProofSection stories={proofStories} locale={locale} />

      {!showAnySection && <EmptyHomeFallback locale={locale} />}

      <EcosystemBanner locale={locale} />

      <WhatsappBlock locale={locale} />
    </>
  );
}
