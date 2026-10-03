import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import type { PersonaKey } from '@sevapremi/validators';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { MissionCreateForm } from './mission-create-form';

export const personas: PersonaKey[] = ['leader', 'expert'];

export const metadata: Metadata = {
  title: 'Propose a Mission | SevaPremi',
  description:
    'Propose a new Mission to anchor Action Circles to a state-wide or national programme.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/missions/create' },
};

export default async function MissionCreatePage({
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
  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/missions/create`);
  }

  // Gate: SevaLeader persona OR platform moderator / admin role.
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
  const isModerator = (roles ?? []).length > 0;

  if (!isLeader && !isModerator) {
    redirect(`/${locale}/missions`);
  }

  const publicSupabase = createPublicClient();
  const { data: localities } = await publicSupabase
    .from('localities')
    .select('id, name, slug')
    .order('name');

  return (
    <MissionCreateForm
      localities={(localities ?? []) as { id: string; name: string; slug: string }[]}
    />
  );
}
