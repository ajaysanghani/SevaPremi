import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import type { PersonaKey } from '@sevapremi/validators';
import { DraftForm } from './DraftForm';

export const metadata: Metadata = {
  title: 'Generate Social Drafts — SevaPremi Admin',
  robots: { index: false, follow: false },
};

export const personas: PersonaKey[] = ['leader', 'expert'];

export default async function SocialDraftPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  // Editorial gate: this tool spends AI budget and drafts land in the shared
  // editorial inbox. isContentAdmin covers content_admin + super_admin.
  if (!(await isContentAdmin(supabase, user.id))) redirect(`/${locale}`);

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight">Generate social drafts</h1>
        <p className="mt-1 text-sm text-gray-500">
          Paste a published story and generate Instagram carousel captions, an X thread, and a
          LinkedIn post. Drafts land in the{' '}
          <a href="../inbox" className="font-medium text-indigo-700 underline">
            Editorial Inbox
          </a>{' '}
          for review before any publishing.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Drafts are never auto-published. Every output requires editorial review and manual copy to
        the publishing platform.
      </div>

      <div className="mt-6">
        <DraftForm locale={locale} />
      </div>
    </div>
  );
}
