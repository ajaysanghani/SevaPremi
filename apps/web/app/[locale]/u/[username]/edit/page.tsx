import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { ProfileBuilderWizard } from './_components/PersonaBuilderWizard';
import type {
  ProfilePlaceRow,
  CategoryOption,
  TagFollow,
  LocalityFollow,
} from './_components/PersonaBuilderWizard';
import { AccountSection } from './_components/AccountSection';
import { RolesCard } from './_components/RolesCard';
import type { PersonaDefinition } from './_components/RolesCard';
import { groupInterestRows } from './interests';

export const personas = PERSONA_KEYS;

type PageParams = { locale: string; username: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'personaBuilder' });
  return { title: `${t('pageTitle')} · SevaPremi`, robots: { index: false } };
}

export default async function ProfileEditPage({ params }: { params: Promise<PageParams> }) {
  const { locale, username } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/u/${username}/edit`);
  }

  const publicClient = createPublicClient();
  const { data: profile } = await publicClient
    .from('profiles')
    .select(
      'id, username, display_name, avatar_url, personas, default_persona, primary_locality_id, username_changed_at',
    )
    .eq('username', username)
    .single();

  if (!profile) notFound();

  const isOwner = profile.id === user.id;
  let isEditor = isOwner;
  if (!isOwner) {
    const { data: isEditorial } = await supabase.rpc('is_editorial');
    isEditor = isEditorial === true;
  }
  if (!isEditor) {
    redirect(`/${locale}/u/${username}`);
  }
  const targetProfileId = isOwner ? undefined : (profile.id as string);

  // Load persona definitions for RolesCard
  const { data: personaDefsRaw } = await publicClient
    .from('persona_definitions')
    .select('slug, label, description, help_slug')
    .order('sort_order')
    .order('slug');

  const personaDefs: PersonaDefinition[] = (personaDefsRaw ?? []).map((d) => ({
    slug: d.slug as string,
    label: d.label as string,
    description: (d.description as string | null) ?? null,
    helpSlug: (d.help_slug as string | null) ?? null,
  }));

  // Load bio/tagline
  const { data: i18n } = await supabase
    .from('profiles_i18n')
    .select('bio, tagline')
    .eq('profile_id', profile.id)
    .eq('locale', locale.split('-')[0] ?? 'en')
    .maybeSingle();

  // Load places (full precision for owner/editor)
  const { data: placesRaw } = await supabase
    .from('profile_places')
    .select('id, kind, title, lat, lng, locality_id, is_primary, is_public, sort_order')
    .eq('profile_id', profile.id)
    .order('sort_order');

  // Resolve locality names for each place that has a locality_id
  const placeLocalityIds = (placesRaw ?? [])
    .map((p) => p.locality_id as string | null)
    .filter(Boolean) as string[];

  const localityNameMap = new Map<string, string>();
  if (placeLocalityIds.length > 0) {
    const { data: locs } = await publicClient
      .from('localities')
      .select('id, name')
      .in('id', placeLocalityIds);
    for (const loc of locs ?? []) {
      localityNameMap.set(loc.id as string, loc.name as string);
    }
  }

  const places: ProfilePlaceRow[] = (placesRaw ?? []).map((p) => ({
    id: p.id as string,
    kind: p.kind as string,
    title: p.title as string,
    lat: p.lat as number | null,
    lng: p.lng as number | null,
    localityId: (p.locality_id as string | null) ?? null,
    localityName: p.locality_id ? (localityNameMap.get(p.locality_id as string) ?? null) : null,
    isPrimary: (p.is_primary as boolean) ?? false,
    isPublic: (p.is_public as boolean) ?? false,
    sortOrder: (p.sort_order as number) ?? 0,
  }));

  // Resolve primary locality name (C3 fix: show current value on load)
  let primaryLocalityName: string | null = null;
  if (profile.primary_locality_id) {
    const { data: loc } = await publicClient
      .from('localities')
      .select('name')
      .eq('id', profile.primary_locality_id as string)
      .maybeSingle();
    primaryLocalityName = (loc?.name as string | null) ?? null;
  }

  // Load all categories for the interest chips
  const { data: catsRaw } = await publicClient
    .from('categories')
    .select('id, label, icon')
    .order('display_order')
    .order('label');

  const categories: CategoryOption[] = (catsRaw ?? []).map((c) => ({
    id: c.id as string,
    label: c.label as string,
    icon: (c.icon as string | null) ?? null,
  }));

  // Load this profile's current category, tag and locality interests
  const { data: interestRows } = await supabase
    .from('profile_interests')
    .select('entity_type, entity_id')
    .eq('follower_id', profile.id as string)
    .in('entity_type', ['category', 'tag', 'locality']);

  const {
    categoryIds: initialCategoryIds,
    tagIds,
    localityIds: localityFollowIds,
  } = groupInterestRows(interestRows);

  let initialTagFollows: TagFollow[] = [];
  if (tagIds.length > 0) {
    const { data: tagRows } = await publicClient
      .from('tags')
      .select('id, canonical_tag')
      .in('id', tagIds);
    initialTagFollows = (tagRows ?? []).map((t) => ({
      id: t.id as string,
      label: t.canonical_tag as string,
    }));
  }

  let initialLocalityFollows: LocalityFollow[] = [];
  if (localityFollowIds.length > 0) {
    const { data: locRows } = await publicClient
      .from('localities')
      .select('id, name')
      .in('id', localityFollowIds);
    initialLocalityFollows = (locRows ?? []).map((l) => ({
      id: l.id as string,
      name: l.name as string,
    }));
  }

  const displayName = (profile.display_name as string | null) ?? username;
  const avatarUrl = (profile.avatar_url as string | null) ?? null;
  const usernameChangedAt = (profile.username_changed_at as string | null) ?? null;

  return (
    <div className="space-y-6 py-4">
      <AccountSection
        username={username}
        displayName={displayName}
        usernameChangedAt={usernameChangedAt}
        targetProfileId={targetProfileId}
      />
      <ProfileBuilderWizard
        locale={locale.split('-')[0] ?? 'en'}
        username={username}
        initialAvatarUrl={avatarUrl}
        initialBio={(i18n?.bio as string | null) ?? null}
        initialTagline={(i18n?.tagline as string | null) ?? null}
        initialPrimaryLocalityId={(profile.primary_locality_id as string | null) ?? null}
        initialPrimaryLocalityName={primaryLocalityName}
        initialPlaces={places}
        categories={categories}
        initialCategoryIds={initialCategoryIds}
        initialTagFollows={initialTagFollows}
        initialLocalityFollows={initialLocalityFollows}
        targetProfileId={targetProfileId}
      />
      <RolesCard
        locale={locale.split('-')[0] ?? 'en'}
        personaDefs={personaDefs}
        initialPersonas={(profile.personas as string[] | null) ?? ['sevapremi']}
        initialDefaultPersona={(profile.default_persona as string | null) ?? null}
        targetProfileId={targetProfileId}
      />
    </div>
  );
}
