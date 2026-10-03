import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import type { PersonaKey } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { isSuperAdmin } from '@/lib/auth/roles';
import { RoleManagerPanel, type ActiveRoleRow } from './_components/RoleManagerPanel';

// Super-admin governance tool. Persona declared for CTA-engine compliance.
export const personas: PersonaKey[] = ['leader'];

export const metadata: Metadata = {
  title: 'Admin — Roles & Access',
  robots: { index: false, follow: false },
};

export default async function AdminAccessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  if (!(await isSuperAdmin(supabase, user.id))) redirect(`/${locale}`);

  // RLS lets super_admin read every row. Active roles only.
  const { data: roleRows } = await supabase
    .from('platform_roles')
    .select('id, user_id, role, scope_category, scope_locality_id, granted_by, granted_at')
    .is('revoked_at', null)
    .order('granted_at', { ascending: false });

  const rows = roleRows ?? [];
  const ids = Array.from(
    new Set(rows.flatMap((r) => [r.user_id, r.granted_by]).filter((x): x is string => Boolean(x))),
  );
  let nameById: Record<string, string> = {};
  if (ids.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, display_name')
      .in('id', ids);
    nameById = Object.fromEntries(
      (profiles ?? []).map(
        (p: { id: string; username: string | null; display_name: string | null }) => [
          p.id,
          p.display_name || p.username || p.id.slice(0, 8),
        ],
      ),
    );
  }

  const active: ActiveRoleRow[] = rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    userName: nameById[r.user_id] ?? r.user_id.slice(0, 8),
    role: r.role,
    scopeCategory: r.scope_category,
    grantedByName: r.granted_by ? (nameById[r.granted_by] ?? r.granted_by.slice(0, 8)) : null,
    grantedAt: r.granted_at,
    isSelf: r.user_id === user.id,
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Roles &amp; Access</h1>
        <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
          Grant or revoke platform roles. Every change is recorded in the audit log.
        </p>
      </header>
      <RoleManagerPanel activeRoles={active} locale={locale} />
    </div>
  );
}
