import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { IntroDeck } from './_components/intro-deck';

// Persona-aware UX (CLAUDE.md hard rule 11). The intro tour is for everyone —
// every persona benefits from seeing the platform end-to-end.
export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'intro.meta' });
  return {
    title: t('title'),
    description: t('description'),
    // Public, but kept out of the index for now — it's a guided onboarding
    // surface, not a content page. Flip to index:true (and add a sitemap entry
    // + JSON-LD) if/when we want it ranking. `follow` stays on so the CTAs pass
    // link equity to /problems, /join, etc.
    robots: { index: false, follow: true },
  };
}

export default async function IntroPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  // PUBLIC route — no auth gate. First-time visitors (logged-out) see the first
  // five slides + a register gate; signed-in members get the full tour. The
  // gate is an engagement device, not a security boundary (the content is
  // marketing), so we just pass an `authed` flag down.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <IntroDeck authed={Boolean(user)} />;
}
