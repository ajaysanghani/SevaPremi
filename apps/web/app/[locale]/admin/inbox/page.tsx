import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import type { PersonaKey } from '@sevapremi/validators';
import { DecisionPanel } from './DecisionPanel';

export const metadata: Metadata = {
  title: 'Editorial Inbox — SevaPremi',
  robots: { index: false, follow: false },
};

export const personas: PersonaKey[] = ['leader', 'expert'];

const SURFACE_LABELS: Record<string, string> = {
  locality_pulse: 'Locality Pulse',
  charter_classifier: 'Charter',
  distress: 'Distress',
  social_drafter: 'Social Drafter',
};

const STATUS_CLASSES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  expired: 'bg-gray-100 text-gray-600',
};

export default async function InboxPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ id?: string }>;
}) {
  const { locale } = await params;
  const { id: selectedId } = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations('editorialInbox');

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  // Editorial gate: the inbox reads ALL ai_suggestions via the service-role
  // admin client (RLS-bypassing), so a role check is the only thing between an
  // ordinary member and the full editorial queue. isContentAdmin covers
  // content_admin + super_admin. Mirrors admin/marketplace/page.tsx.
  if (!(await isContentAdmin(supabase, user.id))) redirect(`/${locale}`);

  const admin = await createAdminClient();

  const { data: suggestions } = await admin
    .from('ai_suggestions')
    .select(
      'id, surface, kind, payload_jsonb, source_entity_type, source_entity_id, status, model, cost_usd, created_at',
    )
    .order('created_at', { ascending: false })
    .limit(100);

  const pending = (suggestions ?? []).filter((s) => s.status === 'pending');
  const decided = (suggestions ?? []).filter((s) => s.status !== 'pending');

  const selected = selectedId
    ? (suggestions ?? []).find((s) => s.id === selectedId)
    : (pending[0] ?? null);

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      {/* Left panel — list */}
      <aside
        className={`w-full shrink-0 overflow-y-auto border-r sm:w-80 ${selected && selectedId ? 'hidden sm:block' : ''}`}
      >
        <div className="sticky top-0 z-10 border-b bg-white px-4 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-sm font-semibold">{t('title')}</h1>
            <div className="flex items-center gap-3">
              <Link
                href={`/${locale}/admin/members`}
                className="text-xs text-indigo-900 hover:underline"
              >
                Members
              </Link>
              <Link
                href={`/${locale}/admin/inbox/metrics`}
                className="text-xs text-indigo-900 hover:underline"
              >
                {t('metricsLink')}
              </Link>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            {pending.length} {t('pending')}
          </p>
        </div>

        {pending.length === 0 && decided.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-gray-400">{t('empty')}</p>
        )}

        {pending.length > 0 && (
          <ul>
            {pending.map((s) => {
              const isSelected = selected?.id === s.id;
              const createdAt = new Date(s.created_at).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              });
              return (
                <li key={s.id}>
                  <a
                    href={`?id=${s.id}`}
                    className={`block border-b px-4 py-3 text-sm transition-colors hover:bg-gray-50 ${isSelected ? 'bg-indigo-50' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{SURFACE_LABELS[s.surface] ?? s.surface}</span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASSES[s.status] ?? ''}`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-xs text-gray-400">
                      <span>{s.kind}</span>
                      <span>{createdAt}</span>
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        )}

        {decided.length > 0 && (
          <>
            <p className="px-4 pt-4 text-xs font-medium uppercase tracking-wide text-gray-400">
              Decided
            </p>
            <ul>
              {decided.map((s) => {
                const isSelected = selected?.id === s.id;
                const createdAt = new Date(s.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                });
                return (
                  <li key={s.id}>
                    <a
                      href={`?id=${s.id}`}
                      className={`block border-b px-4 py-3 text-sm transition-colors hover:bg-gray-50 ${isSelected ? 'bg-indigo-50' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-gray-500">
                          {SURFACE_LABELS[s.surface] ?? s.surface}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASSES[s.status] ?? ''}`}
                        >
                          {s.status}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-xs text-gray-400">
                        <span>{s.kind}</span>
                        <span>{createdAt}</span>
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </aside>

      {/* Right panel — detail */}
      <main
        className={`flex-1 overflow-hidden ${!selectedId && !selected ? 'hidden sm:flex' : 'flex'} flex-col`}
      >
        {selectedId && (
          <a
            href="?"
            className="flex items-center gap-1 border-b px-4 py-2 text-xs text-gray-500 hover:text-gray-700 sm:hidden"
          >
            ← Back to inbox
          </a>
        )}

        {selected ? (
          <DecisionPanel suggestion={selected} />
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-gray-400">
            {t('selectItem')}
          </div>
        )}
      </main>
    </div>
  );
}
