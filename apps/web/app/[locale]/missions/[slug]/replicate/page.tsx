import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { redirect, notFound } from 'next/navigation';
import type { PersonaKey } from '@sevapremi/validators';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { MissionReplicateForm } from './mission-replicate-form';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = createPublicClient();
  const { data } = await supabase.from('missions').select('name').eq('slug', slug).maybeSingle();

  const name = (data?.name as string | null) ?? 'Mission';
  return {
    title: `Replicate "${name}" | SevaPremi`,
    robots: { index: false, follow: false },
    alternates: { canonical: `/missions/${slug}/replicate` },
  };
}

export default async function MissionReplicatePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/missions/${slug}/replicate`);
  }

  // Gate: SevaLeader persona OR platform admin/moderator
  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase.from('profiles').select('personas').eq('id', user.id).single(),
    supabase
      .from('platform_roles')
      .select('role')
      .eq('user_id', user.id)
      .is('revoked_at', null)
      .in('role', ['super_admin', 'content_admin', 'moderator']),
  ]);

  const isLeader = ((profile?.personas as string[] | null) ?? []).includes('leader');
  const isAdmin = (roles ?? []).length > 0;

  if (!isLeader && !isAdmin) {
    redirect(`/${locale}/missions/${slug}`);
  }

  // Fetch source mission (must be active/public to replicate)
  const publicSupabase = createPublicClient();
  const { data: source } = await publicSupabase
    .from('missions')
    .select('id, slug, name, scope_layer, status')
    .eq('slug', slug)
    .neq('status', 'archived')
    .is('deleted_at', null)
    .maybeSingle();

  if (!source) notFound();

  const { data: localities } = await publicSupabase
    .from('localities')
    .select('id, name, slug')
    .order('name');

  return (
    <MissionReplicateForm
      source={{
        id: source.id as string,
        slug: source.slug as string,
        name: source.name as string,
        scope_layer: source.scope_layer as string | null,
      }}
      localities={(localities ?? []) as { id: string; name: string; slug: string }[]}
    />
  );
}
