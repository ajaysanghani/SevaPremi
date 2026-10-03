import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { NewCollectionForm } from './_components/NewCollectionForm';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Blueprint collections',
  robots: { index: false, follow: false },
};

const STATUS_CLASSES: Record<string, string> = {
  draft: 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]',
  active: 'bg-emerald-100 text-emerald-900',
  archived: 'bg-gray-100 text-gray-700',
};

type CollectionRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  position: number;
};

export default async function AdminCollectionsPage({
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
  if (!user) redirect(`/${locale}/login`);
  if (!(await isContentAdmin(supabase, user.id))) redirect(`/${locale}`);

  const admin = await createAdminClient();
  const { data: collectionsRaw } = await admin
    .from('blueprint_collections')
    .select('id, slug, title, status, position')
    .order('position', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(200);
  const collections = (collectionsRaw ?? []) as CollectionRow[];

  // Item counts in one query.
  const countById = new Map<string, number>();
  if (collections.length > 0) {
    const { data: itemRows } = await admin
      .from('blueprint_collection_items')
      .select('collection_id')
      .in(
        'collection_id',
        collections.map((c) => c.id),
      );
    for (const it of (itemRows ?? []) as Array<{ collection_id: string }>) {
      countById.set(it.collection_id, (countById.get(it.collection_id) ?? 0) + 1);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav aria-label="Blueprint admin sections" className="flex flex-wrap gap-4 text-sm">
        <Link
          href="/admin/blueprints"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          Listings
        </Link>
        <Link
          href="/admin/blueprints/orders"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          Orders
        </Link>
        <Link
          href="/admin/blueprints/payouts"
          className="text-[rgb(var(--muted-foreground))] hover:underline"
        >
          KYC / Payouts
        </Link>
        <span className="font-semibold text-[rgb(var(--foreground))]">Collections</span>
      </nav>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Blueprint collections
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        Curate themed bundles of Solution Blueprints. Active collections appear on the marketplace.
      </p>

      <NewCollectionForm locale={locale} />

      <h2 className="mt-8 text-base font-semibold text-[rgb(var(--foreground))]">
        All collections
      </h2>
      {collections.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-[rgb(var(--border))] p-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
          No collections yet — create one above.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[rgb(var(--border))] rounded-2xl border border-[rgb(var(--border))]">
          {collections.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <Link
                  href={`/admin/blueprints/collections/${c.id}` as never}
                  className="font-medium text-indigo-900 hover:underline"
                >
                  {c.title}
                </Link>
                <p className="font-mono text-xs text-[rgb(var(--muted-foreground))]">
                  /{c.slug} · {countById.get(c.id) ?? 0} items · pos {c.position}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                  STATUS_CLASSES[c.status] ?? 'bg-gray-100 text-gray-700'
                }`}
              >
                {c.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
