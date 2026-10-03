'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { escapeLike } from '@/lib/marketplace/facet-display';
import {
  blueprintCollectionUpsertInput,
  blueprintCollectionItemInput,
} from '@sevapremi/validators';

const uuidSchema = z.string().uuid('Must be a valid UUID');

type Result = { ok: true } | { ok: false; error: string };
type CreateResult = { ok: true; id: string } | { ok: false; error: string };

// All collection writes are editorial. Each action re-checks isContentAdmin (server
// actions can't trust the page gate), then writes via the admin client (the existing
// /admin/blueprints pattern); RLS still protects every non-editorial path.
async function requireEditorial() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, ok: false as const };
  if (!(await isContentAdmin(supabase, user.id))) return { user, ok: false as const };
  return { user, ok: true as const };
}

export async function createCollection(input: unknown, locale: string): Promise<CreateResult> {
  const parsed = blueprintCollectionUpsertInput.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };

  const gate = await requireEditorial();
  if (!gate.ok || !gate.user) return { ok: false, error: 'Editorial access required.' };

  const admin = await createAdminClient();
  const { data, error } = await admin
    .from('blueprint_collections')
    .insert({
      slug: parsed.data.slug,
      title: parsed.data.title,
      description_md: parsed.data.description_md ?? null,
      status: parsed.data.status,
      position: parsed.data.position,
      curated_by: gate.user.id,
    })
    .select('id')
    .single();
  if (error) {
    return {
      ok: false,
      error:
        error.code === '23505' ? 'That slug is already taken.' : 'Could not create collection.',
    };
  }
  revalidatePath(`/${locale}/admin/blueprints/collections`);
  return { ok: true, id: (data as { id: string }).id };
}

export async function updateCollection(
  collectionId: unknown,
  input: unknown,
  locale: string,
): Promise<Result> {
  const idParsed = uuidSchema.safeParse(collectionId);
  if (!idParsed.success) return { ok: false, error: 'Invalid collection ID.' };
  const parsed = blueprintCollectionUpsertInput.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };

  const gate = await requireEditorial();
  if (!gate.ok) return { ok: false, error: 'Editorial access required.' };

  const admin = await createAdminClient();
  const { error } = await admin
    .from('blueprint_collections')
    .update({
      slug: parsed.data.slug,
      title: parsed.data.title,
      description_md: parsed.data.description_md ?? null,
      status: parsed.data.status,
      position: parsed.data.position,
    })
    .eq('id', idParsed.data);
  if (error) {
    return {
      ok: false,
      error:
        error.code === '23505' ? 'That slug is already taken.' : 'Could not update collection.',
    };
  }
  revalidatePath(`/${locale}/admin/blueprints/collections`);
  revalidatePath(`/${locale}/admin/blueprints/collections/${idParsed.data}`);
  revalidatePath(`/${locale}/solution-marketplace/collections/${parsed.data.slug}`);
  return { ok: true };
}

export async function addCollectionItem(
  collectionId: unknown,
  rawContentId: unknown,
  locale: string,
): Promise<Result> {
  const idParsed = uuidSchema.safeParse(collectionId);
  if (!idParsed.success) return { ok: false, error: 'Invalid collection ID.' };
  const parsed = blueprintCollectionItemInput.safeParse({ blueprint_content_id: rawContentId });
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };

  const gate = await requireEditorial();
  if (!gate.ok || !gate.user) return { ok: false, error: 'Editorial access required.' };

  const admin = await createAdminClient();
  const { error } = await admin.from('blueprint_collection_items').insert({
    collection_id: idParsed.data,
    blueprint_content_id: parsed.data.blueprint_content_id,
    position: parsed.data.position,
    added_by: gate.user.id,
  });
  if (error) {
    return {
      ok: false,
      error: error.code === '23505' ? 'Already in this collection.' : 'Could not add blueprint.',
    };
  }
  revalidatePath(`/${locale}/admin/blueprints/collections/${idParsed.data}`);
  return { ok: true };
}

export async function removeCollectionItem(
  collectionId: unknown,
  rawContentId: unknown,
  locale: string,
): Promise<Result> {
  const idParsed = uuidSchema.safeParse(collectionId);
  const contentParsed = uuidSchema.safeParse(rawContentId);
  if (!idParsed.success || !contentParsed.success) return { ok: false, error: 'Invalid input.' };

  const gate = await requireEditorial();
  if (!gate.ok) return { ok: false, error: 'Editorial access required.' };

  const admin = await createAdminClient();
  const { error } = await admin
    .from('blueprint_collection_items')
    .delete()
    .eq('collection_id', idParsed.data)
    .eq('blueprint_content_id', contentParsed.data);
  if (error) return { ok: false, error: 'Could not remove blueprint.' };
  revalidatePath(`/${locale}/admin/blueprints/collections/${idParsed.data}`);
  return { ok: true };
}

export type BlueprintSearchResult = { content_id: string; slug: string; title: string };

export async function searchBlueprintsForCollection(
  query: string,
): Promise<BlueprintSearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const gate = await requireEditorial();
  if (!gate.ok) return [];

  const admin = await createAdminClient();
  // Escape LIKE metacharacters so a literal % / _ / \ in the query isn't a wildcard.
  const escaped = escapeLike(q);
  // Match English titles, resolve slugs (2 queries, no N+1).
  const { data: i18nRows } = await admin
    .from('content_i18n')
    .select('content_id, title')
    .eq('locale', 'en')
    .ilike('title', `%${escaped}%`)
    .limit(10);
  const rows = (i18nRows ?? []) as Array<{ content_id: string; title: string }>;
  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.content_id);
  const { data: contentRows } = await admin
    .from('content')
    .select('id, slug')
    .in('id', ids)
    .eq('type', 'solution_blueprint')
    .is('deleted_at', null);
  const slugById = new Map(
    ((contentRows ?? []) as Array<{ id: string; slug: string }>).map((c) => [c.id, c.slug]),
  );

  return rows
    .filter((r) => slugById.has(r.content_id))
    .map((r) => ({ content_id: r.content_id, slug: slugById.get(r.content_id)!, title: r.title }));
}
