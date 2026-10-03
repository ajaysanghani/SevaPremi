import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { CollectionMetaForm } from '../_components/CollectionMetaForm';
import { CollectionItemsManager, type CollectionItem } from '../_components/CollectionItemsManager';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Edit collection',
  robots: { index: false, follow: false },
};

export default async function AdminCollectionEditPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  if (!(await isContentAdmin(supabase, user.id))) redirect(`/${locale}`);

  const admin = await createAdminClient();
  const { data: collectionRaw } = await admin
    .from('blueprint_collections')
    .select('id, slug, title, description_md, status, position')
    .eq('id', id)
    .maybeSingle();
  if (!collectionRaw) notFound();
  const collection = collectionRaw as {
    id: string;
    slug: string;
    title: string;
    description_md: string | null;
    status: string;
    position: number;
  };

  // Items, ordered, with English titles + slugs.
  const { data: itemRows } = await admin
    .from('blueprint_collection_items')
    .select('blueprint_content_id, position')
    .eq('collection_id', id)
    .order('position', { ascending: true });
  const itemIds = (
    (itemRows ?? []) as Array<{ blueprint_content_id: string; position: number }>
  ).map((r) => r.blueprint_content_id);

  let items: CollectionItem[] = [];
  if (itemIds.length > 0) {
    const [{ data: contentRows }, { data: i18nRows }] = await Promise.all([
      admin.from('content').select('id, slug').in('id', itemIds),
      admin
        .from('content_i18n')
        .select('content_id, title')
        .in('content_id', itemIds)
        .eq('locale', 'en'),
    ]);
    const slugById = new Map(
      ((contentRows ?? []) as Array<{ id: string; slug: string }>).map((c) => [c.id, c.slug]),
    );
    const titleById = new Map(
      ((i18nRows ?? []) as Array<{ content_id: string; title: string }>).map((c) => [
        c.content_id,
        c.title,
      ]),
    );
    items = itemIds.map((cid) => ({
      content_id: cid,
      slug: slugById.get(cid) ?? '',
      title: titleById.get(cid) ?? slugById.get(cid) ?? cid.slice(0, 8),
    }));
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href="/admin/blueprints/collections"
        className="text-sm text-[rgb(var(--muted-foreground))] hover:underline"
      >
        ← All collections
      </Link>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Edit collection
      </h1>
      <Link
        href={`/solution-marketplace/collections/${collection.slug}` as never}
        className="mt-1 inline-block font-mono text-xs text-indigo-700 hover:underline"
      >
        /solution-marketplace/collections/{collection.slug} ↗
      </Link>

      <CollectionMetaForm locale={locale} collectionId={collection.id} initial={collection} />

      <CollectionItemsManager locale={locale} collectionId={collection.id} initialItems={items} />
    </main>
  );
}
