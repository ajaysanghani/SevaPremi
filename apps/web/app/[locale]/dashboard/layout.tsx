import { getTranslations, setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getMyPlatformRoles } from '@/lib/auth/roles';
import { DashboardSidebar, type DashboardMenuItem } from './_components/DashboardSidebar';

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'dashboard' });

  const menu: DashboardMenuItem[] = [
    { id: 'overview', label: t('menu.overview'), href: '/dashboard', iconKey: 'overview' },
    {
      id: 'contributions',
      label: t('menu.myContributions'),
      href: '/dashboard/contributions',
      iconKey: 'heart',
    },
    { id: 'rsvps', label: t('menu.rsvps'), href: '/dashboard/rsvps', iconKey: 'calendar' },
    {
      id: 'circles',
      label: t('menu.circlesIveJoined'),
      href: '/dashboard/circles',
      iconKey: 'target',
    },
    {
      id: 'endorsements',
      label: t('menu.endorsements'),
      href: '/dashboard/endorsements',
      iconKey: 'award',
    },
    { id: 'invite', label: t('menu.invite'), href: '/dashboard/invite', iconKey: 'gift' },
    { id: 'settings', label: t('menu.settings'), href: '/dashboard/settings', iconKey: 'settings' },
  ];

  // Super-admins get a governance entry that deep-links to the /admin tool.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const roles = await getMyPlatformRoles(supabase, user?.id);
  if (roles.includes('super_admin')) {
    menu.push({
      id: 'access',
      label: t('menu.access'),
      href: '/admin/access',
      iconKey: 'shield',
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
          {t('title')}
        </h1>
        <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">{t('subtitle')}</p>
      </header>

      <div className="flex flex-col gap-6 lg:flex-row">
        <DashboardSidebar items={menu} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
