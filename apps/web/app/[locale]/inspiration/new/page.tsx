import type { Metadata } from 'next';
import type { PersonaKey } from '@sevapremi/validators';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { InspirationForm } from './InspirationForm';

export const personas: PersonaKey[] = ['sevapremi', 'influencer', 'leader'];

export const metadata: Metadata = {
  title: 'Share an Inspiration',
  robots: { index: false, follow: false },
};

export default async function NewInspirationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/inspiration/new`);
  }

  return <InspirationForm locale={locale} />;
}
