import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ProblemForm } from './problem-form';

export const metadata: Metadata = {
  title: 'Report a Problem',
  robots: { index: false, follow: false },
};

export default async function NewProblemPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/problems/new`);
  }

  return <ProblemForm />;
}
