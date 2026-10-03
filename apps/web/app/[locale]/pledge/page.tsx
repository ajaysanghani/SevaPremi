import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { PledgePageView } from '@/components/decks/pledge-page-view';
import { translatedPageMetadata, pledgeSeo } from '@/lib/decks/meta';
import { pledgePage } from './content';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = pledgePage.personas;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return translatedPageMetadata(pledgeSeo(pledgePage), locale);
}

export default async function PledgePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PledgePageView page={pledgePage} locale={locale} />;
}
