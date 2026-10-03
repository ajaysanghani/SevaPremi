import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { canAccessAdminUnit, isSuperAdmin } from '@/lib/auth/roles';
import { FormatsAdminClient, type AdminFormatRow } from './FormatsAdminClient';

export const personas = ['volunteer'] as const;
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Circle formats · Admin · SevaPremi',
  robots: { index: false },
};

export default async function AdminFormatsPage({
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
  if (!user) redirect(`/${locale}/login?next=/${locale}/admin/formats`);

  const allowed =
    (await isSuperAdmin(supabase, user.id)) ||
    (await canAccessAdminUnit(supabase, 'sevamilan')) ||
    (await canAccessAdminUnit(supabase, 'swavikas'));
  if (!allowed) redirect(`/${locale}`);

  const [{ data: formats }, { data: circles }] = await Promise.all([
    supabase
      .from('circle_formats')
      .select('id, unit, slug, name, tagline, status, sort_order')
      .is('deleted_at', null)
      .order('unit', { ascending: true })
      .order('sort_order', { ascending: true }),
    supabase
      .from('local_circles')
      .select('format_id')
      .eq('is_active', true)
      .not('format_id', 'is', null),
  ]);

  const counts = new Map<string, number>();
  for (const r of (circles ?? []) as { format_id: string }[]) {
    counts.set(r.format_id, (counts.get(r.format_id) ?? 0) + 1);
  }

  const rows: AdminFormatRow[] = ((formats ?? []) as Omit<AdminFormatRow, 'chapter_count'>[]).map(
    (f) => ({ ...f, chapter_count: counts.get(f.id) ?? 0 }),
  );

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="font-display text-2xl font-semibold tracking-tight">Circle formats</h1>
      <p className="text-ink-muted mt-2 text-sm">
        The curated formats that run as local circles across India. Public pages show only{' '}
        <strong>active</strong> formats.
      </p>
      <FormatsAdminClient locale={locale} rows={rows} />
    </div>
  );
}
