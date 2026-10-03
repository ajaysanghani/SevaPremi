import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { BadgeCheck, FileText, Layers, Lightbulb } from 'lucide-react';
import type { PersonaKey } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Admin — Solution Marketplace',
  robots: { index: false, follow: false },
};

export default async function AdminMarketplacePage({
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
  const [bpRes, expertRes, innovatorRes, activeCollRes, draftCollRes] = await Promise.all([
    admin
      .from('content')
      .select('*', { count: 'exact', head: true })
      .eq('type', 'solution_blueprint')
      .is('deleted_at', null),
    admin
      .from('profile_facets')
      .select('*', { count: 'exact', head: true })
      .eq('facet_kind', 'expert')
      .eq('status', 'listed'),
    admin
      .from('profile_facets')
      .select('*', { count: 'exact', head: true })
      .eq('facet_kind', 'innovator')
      .eq('status', 'listed'),
    admin
      .from('blueprint_collections')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active'),
    admin
      .from('blueprint_collections')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'draft'),
  ]);
  const blueprints = bpRes.count ?? 0;
  const experts = expertRes.count ?? 0;
  const innovators = innovatorRes.count ?? 0;
  const activeCollections = activeCollRes.count ?? 0;
  const draftCollections = draftCollRes.count ?? 0;

  const stats = [
    { label: 'Blueprints', value: blueprints, icon: FileText, href: '/admin/blueprints' },
    { label: 'Listed experts', value: experts, icon: BadgeCheck, href: '/solution-experts' },
    {
      label: 'Listed innovators',
      value: innovators,
      icon: Lightbulb,
      href: '/solution-innovators',
    },
    {
      label: 'Active collections',
      value: activeCollections,
      icon: Layers,
      href: '/admin/blueprints/collections',
    },
  ] as const;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
        Solution Marketplace
      </h1>
      <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
        A snapshot of what&apos;s live across the marketplace, plus quick links to curate it.
      </p>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link
            key={label}
            href={href as never}
            className="group rounded-xl border border-[rgb(var(--border))] p-4 transition hover:border-[rgb(var(--brand-300))]"
          >
            <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </dt>
            <dd className="mt-1 text-2xl font-bold text-[rgb(var(--foreground))]">
              {value.toLocaleString('en-IN')}
            </dd>
          </Link>
        ))}
      </dl>

      {draftCollections > 0 && (
        <p className="mt-4 text-sm text-[rgb(var(--muted-foreground))]">
          {draftCollections} draft {draftCollections === 1 ? 'collection' : 'collections'} not yet
          published.
        </p>
      )}

      <h2 className="mt-8 text-base font-semibold text-[rgb(var(--foreground))]">Curate</h2>
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(
          [
            { label: 'Blueprint listings & sales', href: '/admin/blueprints' },
            { label: 'Collections', href: '/admin/blueprints/collections' },
            { label: 'Verification queue', href: '/admin/verification-queue' },
            { label: 'View public marketplace', href: '/solution-marketplace' },
          ] as const
        ).map(({ label, href }) => (
          <li key={label}>
            <Link
              href={href as never}
              className="block rounded-xl border border-[rgb(var(--border))] px-4 py-3 text-sm font-medium text-indigo-900 transition hover:border-[rgb(var(--brand-300))] hover:underline"
            >
              {label} →
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
