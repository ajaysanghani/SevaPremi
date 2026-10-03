import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { DeckPageView } from '@/components/decks/deck-page-view';
import { deckSeo, translatedPageMetadata } from '@/lib/decks/meta';
import { smartHuman } from './content';

// Personas this route serves — drives Smart Visibility / persona-aware UX (rule 11).
export const personas: PersonaKey[] = smartHuman.personas;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return translatedPageMetadata(deckSeo(smartHuman), locale);
}

export default async function SmartHumanPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DeckPageView deck={smartHuman} locale={locale} />;
}
