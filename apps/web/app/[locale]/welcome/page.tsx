import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createPublicClient } from '@/lib/supabase/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { WelcomeWizard } from './welcome-wizard';

// Rule 11: declare personas served by this route (welcome = all personas)
export const personas = PERSONA_KEYS;

const PILOT_SLUGS = [
  'auroville',
  'tiruvannamalai',
  'dharamshala',
  'bir',
  'guwahati',
  'patdi-block',
  'bengaluru-ward',
  'pune-ward',
  'mumbai-ward',
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'welcome.meta' });
  return {
    title: t('title'),
    description: t('description'),
    robots: { index: false, follow: false },
  };
}

export default async function WelcomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/welcome`)}`);
  }

  // If the user already completed onboarding, skip the welcome flow
  const { data: profile } = await supabase
    .from('profiles')
    .select('personas, primary_locality_id')
    .eq('id', user.id)
    .single();

  if (profile && Array.isArray(profile.personas) && profile.personas.length > 0) {
    redirect(`/${locale}`);
  }

  const publicClient = createPublicClient();

  // Pilot localities with full details
  const { data: localitiesRaw } = await publicClient
    .from('localities')
    .select('id, slug, name, region')
    .in('slug', PILOT_SLUGS);

  const pilotLocalities = (localitiesRaw ?? []).map((l) => ({
    id: l.id as string,
    label: l.name as string,
    region: (l.region as string | null) ?? '',
  }));

  // All categories for chip picker
  const { data: catsRaw } = await publicClient
    .from('categories')
    .select('id, label, icon')
    .order('display_order')
    .order('label');

  const categories = (catsRaw ?? []).map((c) => ({
    id: c.id as string,
    label: c.label as string,
    icon: (c.icon as string | null) ?? null,
  }));

  return <WelcomeWizard pilotLocalities={pilotLocalities} categories={categories} />;
}
