import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { getSelectedLocation } from '@/lib/location-cookie';
import { StartCircleForm } from './StartCircleForm';

export const personas = ['citizen', 'connector', 'activist', 'beneficiary'] as const;
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Start a circle · SevaPremi',
  description:
    'Start a local circle of any format in your neighbourhood and invite neighbours nearby.',
  robots: { index: false },
};

export default async function StartCirclePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ format?: string }>;
}) {
  const { locale } = await params;
  const { format: formatSlug } = await searchParams;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/local-circles/new`);

  const loc = await getSelectedLocation();

  // Resolve the viewer's selected location to a locality row.
  let localityId: string | null = null;
  let localityLabel = loc?.label ?? '';
  if (loc) {
    const pub = createPublicClient();
    const { data: resolved } = await pub.rpc('resolve_locality', {
      p_lat: loc.lat,
      p_lng: loc.lng,
    });
    localityId = (resolved as string | null) ?? null;
    if (localityId) {
      const { data: l } = await pub
        .from('localities')
        .select('name')
        .eq('id', localityId)
        .maybeSingle();
      if (l?.name) localityLabel = l.name as string;
    }
  }

  const pub = createPublicClient();
  const { data: formats } = await pub
    .from('circle_formats')
    .select('id, name, unit, slug')
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('unit', { ascending: true })
    .order('sort_order', { ascending: true });

  const formatRows = (formats ?? []) as { id: string; name: string; unit: string; slug: string }[];
  const preselected = formatRows.find((f) => f.slug === formatSlug)?.id ?? null;

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        Start a circle
      </h1>
      <p className="text-ink-muted mt-2 text-sm">
        Pick a format and start it in your neighbourhood. Neighbours nearby will see it in the
        near→far list and can join.
      </p>

      {!localityId ? (
        <div className="border-border bg-surface-sunken mt-6 rounded-xl border border-dashed px-6 py-8 text-center">
          <p className="text-ink-muted text-sm">
            First, set your location using the selector in the top bar — your circle needs a place
            so neighbours can find it.
          </p>
          <Link
            href={`/${locale}/local-circles`}
            className="text-brand-700 mt-3 inline-block text-sm font-semibold underline"
          >
            Back to circles
          </Link>
        </div>
      ) : formatRows.length === 0 ? (
        <p className="text-ink-muted mt-6 text-sm">No formats are available yet.</p>
      ) : (
        <StartCircleForm
          locale={locale}
          formats={formatRows}
          preselectedFormatId={preselected}
          localityId={localityId}
          localityLabel={localityLabel}
        />
      )}
    </div>
  );
}
