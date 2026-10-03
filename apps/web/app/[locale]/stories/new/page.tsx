import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import { ArrowLeft } from 'lucide-react';
import { StoryForm } from './_components/StoryForm';

export const dynamic = 'force-dynamic';
export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Share a Story — SevaPremi',
  description: 'Document what happened — a win, a setback, or a work in progress.',
  robots: { index: false },
};

export default async function NewStoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/stories/new`);
  }

  const publicClient = createPublicClient();

  const [{ data: localitiesRaw }, { data: categoriesRaw }] = await Promise.all([
    publicClient.from('localities').select('id, name').order('name'),
    publicClient
      .from('categories')
      .select('id, slug, label')
      .is('parent_id', null)
      .order('display_order'),
  ]);

  const localities = (localitiesRaw ?? []).map((l) => ({
    id: l.id as string,
    name: l.name as string,
  }));

  const categories = (categoriesRaw ?? []).map((c) => ({
    id: c.id as string,
    slug: c.slug as string,
    label: c.label as string,
  }));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link
        href="/stories"
        className="inline-flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Stories
      </Link>

      <header className="mb-8 mt-6">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Share a story</h1>
        <p className="mt-2 text-base text-[rgb(var(--muted-foreground))]">
          Document what happened — a win, a setback, or a work still in progress. Real stories,
          including failures, are the most valuable learning for the next community.
        </p>
      </header>

      <StoryForm locale={locale} localities={localities} categories={categories} />
    </div>
  );
}
