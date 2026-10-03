'use client';

import { useState, useTransition } from 'react';
import { HandCoins, LogIn, CheckCircle2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { fundMission } from '../actions';

type Props = {
  missionId: string;
  missionSlug: string;
  locale: string;
  ngoStakeholderId: string;
  userId: string | null;
};

export function FundButton({ missionId, missionSlug, locale, ngoStakeholderId, userId }: Props) {
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleFund() {
    setErrorMsg(null);
    startTransition(async () => {
      const result = await fundMission(missionId, ngoStakeholderId);
      if (result.ok) {
        setDone(true);
      } else {
        setErrorMsg(result.error);
      }
    });
  }

  if (!userId) {
    return (
      <Link
        href={`/login?next=/${locale}/missions/${missionSlug}` as never}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
      >
        <LogIn size={15} aria-hidden="true" />
        Fund this Mission
      </Link>
    );
  }

  if (done) {
    return (
      <span className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
        <CheckCircle2 size={15} aria-hidden="true" />
        Referral recorded
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleFund}
        disabled={isPending}
        aria-label="Fund this Mission — records your intent to donate directly to the NGO"
        className={[
          'inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[rgb(var(--brand-400))] px-4 py-2.5 text-sm font-semibold text-[rgb(var(--brand-700))] transition-colors hover:bg-[rgb(var(--brand-50))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]',
          isPending && 'opacity-60',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <HandCoins size={15} aria-hidden="true" />
        {isPending ? 'Saving…' : 'Fund this Mission'}
      </button>
      {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
    </div>
  );
}
