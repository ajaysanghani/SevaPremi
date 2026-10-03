'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createStoryInput } from '@sevapremi/validators';

export type StoryActionResult = { ok: false; error: string };

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
    .replace(/-$/, '');
  const suffix = Date.now().toString(36).slice(-5);
  return `${base || 'story'}-${suffix}`;
}

export async function submitStory(
  locale: string,
  input: unknown,
): Promise<StoryActionResult | never> {
  const parsed = createStoryInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input.' };
  }
  const { title, bodyMd, kind, localityId, categoryId } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: 'Sign in to share your story.' };

  const slug = generateSlug(title);

  // Insert content row — enters moderation queue (under_review), not immediately public.
  const { data: content, error: contentErr } = await supabase
    .from('content')
    .insert({
      type: 'story',
      slug,
      author_id: user.id,
      locality_id: localityId || null,
      category_id: categoryId || null,
      visibility: 'public',
      moderation_state: 'under_review',
      source_lang: 'en',
      source_modality: 'text',
    })
    .select('id')
    .single();

  if (contentErr || !content) {
    return { ok: false, error: 'Could not save your story. Try again.' };
  }

  const contentId = content.id as string;

  // Insert i18n (title + body)
  const { error: i18nErr } = await supabase.from('content_i18n').insert({
    content_id: contentId,
    locale: 'en',
    title,
    body_md: bodyMd,
  });
  if (i18nErr) {
    return { ok: false, error: 'Could not save story content.' };
  }

  // Insert story_details
  const { error: sdErr } = await supabase.from('story_details').insert({
    content_id: contentId,
    kind,
    is_final: false,
    metrics: {},
  });
  if (sdErr) {
    return { ok: false, error: 'Could not save story details.' };
  }

  redirect(`/${locale}/stories?submitted=1`);
}
