import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { AuthDoorway } from '@/components/auth-doorway';
import { createPublicClient } from '@/lib/supabase/server';
import { ReferralClickTracker } from './_components/ReferralClickTracker';
import { PERSONA_KEYS } from '@sevapremi/validators';

// Public auth route — serves all personas.
export const personas = PERSONA_KEYS;

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

type PageParams = { locale: string };
type PageSearchParams = { ref?: string; next?: string };

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<PageSearchParams>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { ref } = await searchParams;

  if (!ref) return {};

  const t = await getTranslations({ locale, namespace: 'join' });
  const publicClient = createPublicClient();
  const { data: referrer } = await publicClient
    .from('profiles')
    .select('display_name, avatar_url')
    .eq('username', ref)
    .maybeSingle();

  if (!referrer) return {};

  const name = (referrer.display_name as string | null) ?? 'Someone';
  const title = t('og.title', { name });
  const description = t('og.description', { name });
  const ogImage = referrer.avatar_url
    ? { url: referrer.avatar_url as string, alt: name }
    : { url: `${BASE_URL}/api/og/join?ref=${encodeURIComponent(ref)}&locale=${locale}` };

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      locale,
      type: 'website',
      images: [ogImage],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function JoinPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<PageSearchParams>;
}) {
  const { locale } = await params;
  const { ref, next } = await searchParams;
  setRequestLocale(locale);

  let referrer: { name: string } | null = null;
  if (ref) {
    const publicClient = createPublicClient();
    const { data } = await publicClient
      .from('profiles')
      .select('display_name')
      .eq('username', ref)
      .maybeSingle();
    const name = data?.display_name as string | null | undefined;
    if (name) referrer = { name };
  }

  return (
    <>
      {ref && <ReferralClickTracker referralCode={ref} />}
      <AuthDoorway mode="join" next={next} referrer={referrer} />
    </>
  );
}
