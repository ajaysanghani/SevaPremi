'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, UserCog } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { reassignSaathiMentor } from '../../actions';

type EligibleMentor = {
  id: string;
  username: string | null;
  full_name: string | null;
};

type Props = {
  applicationId: string;
  currentMentorId: string | null;
  eligibleMentors: EligibleMentor[];
};

export function ReassignMentorPanel({ applicationId, currentMentorId, eligibleMentors }: Props) {
  const t = useTranslations('saathiAdminApplications.reassign');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [newMentorId, setNewMentorId] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (!newMentorId) {
      setError(t('errorPick'));
      return;
    }
    if (newMentorId === currentMentorId) {
      setError(t('errorSame'));
      return;
    }
    if (!confirm(t('confirm'))) return;
    startTransition(async () => {
      const r = await reassignSaathiMentor({ applicationId, newMentorId });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setOpen(false);
      setNewMentorId('');
      router.refresh();
    });
  }

  const candidates = eligibleMentors.filter((m) => m.id !== currentMentorId);

  return (
    <section className="rounded-lg border border-amber-200 bg-amber-50 p-5">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wider text-amber-900">
        {t('title')}
      </h2>
      <p className="mb-3 text-sm text-amber-900/80">{t('lead')}</p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
        >
          <UserCog className="h-4 w-4" aria-hidden="true" />
          {t('cta')}
        </button>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="rm-new-mentor"
              className="mb-1 block text-xs font-medium text-amber-900"
            >
              {t('newMentorLabel')}
            </label>
            <select
              id="rm-new-mentor"
              required
              value={newMentorId}
              onChange={(e) => setNewMentorId(e.currentTarget.value)}
              className="w-full max-w-md rounded-md border border-amber-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="">{t('newMentorPlaceholder')}</option>
              {candidates.map((m) => (
                <option key={m.id} value={m.id}>
                  {(m.full_name ?? m.username ?? m.id).trim()}
                </option>
              ))}
            </select>
            {candidates.length === 0 ? (
              <p className="mt-1 text-xs text-amber-900/70">{t('noCandidates')}</p>
            ) : null}
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isPending || candidates.length === 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserCog className="h-4 w-4" aria-hidden="true" />
              )}
              {t('confirmCta')}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError('');
              }}
              disabled={isPending}
              className="rounded-md border border-amber-300 bg-white px-4 py-2 text-sm text-amber-900 hover:bg-amber-100"
            >
              {t('cancel')}
            </button>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          ) : null}
        </form>
      )}
    </section>
  );
}
