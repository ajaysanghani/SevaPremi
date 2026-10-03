'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import type { BlueprintPayoutAccountSafe } from '@sevapremi/validators';
import { submitPayoutKyc } from './actions';

const KYC_BADGE: Record<string, string> = {
  pending: 'bg-[rgb(var(--muted))] text-[rgb(var(--muted-foreground))]',
  under_review: 'bg-amber-100 text-amber-900',
  activated: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-rose-100 text-rose-900',
};

const KYC_LABEL: Record<string, string> = {
  pending: 'Not submitted',
  under_review: 'Under review',
  activated: 'Verified — ready to receive payouts',
  rejected: 'Rejected',
};

export function PayoutKycForm({
  ownerKind,
  ownerId,
  title,
  subtitle,
  locale,
  account,
}: {
  ownerKind: 'designer' | 'ngo';
  ownerId: string;
  title: string;
  subtitle: string;
  locale: string;
  account: BlueprintPayoutAccountSafe | null;
}) {
  const [holderName, setHolderName] = useState(account?.account_holder_name ?? '');
  const [panLast4, setPanLast4] = useState('');
  const [bankLast4, setBankLast4] = useState('');
  const [ifsc, setIfsc] = useState(account?.bank_ifsc ?? '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const status = account?.kyc_status ?? 'pending';

  function handleSubmit() {
    setError('');
    setSaved(false);
    startTransition(async () => {
      const result = await submitPayoutKyc(locale, {
        owner_kind: ownerKind,
        owner_id: ownerId,
        account_holder_name: holderName,
        pan_last4: panLast4,
        bank_account_last4: bankLast4,
        bank_ifsc: ifsc,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      setPanLast4('');
      setBankLast4('');
    });
  }

  return (
    <section className="mb-6 rounded-2xl border border-[rgb(var(--border))] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[rgb(var(--foreground))]">{title}</h2>
          <p className="mt-0.5 text-sm text-[rgb(var(--muted-foreground))]">{subtitle}</p>
        </div>
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
            KYC_BADGE[status] ?? KYC_BADGE.pending
          }`}
        >
          {KYC_LABEL[status] ?? status}
        </span>
      </div>

      {status === 'rejected' && account?.kyc_rejection_reason && (
        <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          Reviewer note: {account.kyc_rejection_reason}
        </p>
      )}

      <p className="mt-4 text-xs text-[rgb(var(--muted-foreground))]">
        We never store your full PAN or bank account number — only the last 4 digits, for your
        records. Full verification is completed securely by our payments partner (Razorpay).
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-[rgb(var(--foreground))]">
            Account holder name
          </span>
          <input
            type="text"
            value={holderName}
            onChange={(e) => setHolderName(e.target.value)}
            placeholder="As on the bank account"
            className="min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-[rgb(var(--foreground))]">IFSC code</span>
          <input
            type="text"
            value={ifsc}
            onChange={(e) => setIfsc(e.target.value.toUpperCase())}
            placeholder="e.g. HDFC0001234"
            maxLength={11}
            className="min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-[rgb(var(--foreground))]">
            PAN — last 4 characters
          </span>
          <input
            type="text"
            value={panLast4}
            onChange={(e) => setPanLast4(e.target.value.toUpperCase())}
            placeholder={account?.pan_last4 ? `On file: ${account.pan_last4}` : 'e.g. 234F'}
            maxLength={4}
            className="min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-[rgb(var(--foreground))]">
            Bank account — last 4 digits
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={bankLast4}
            onChange={(e) => setBankLast4(e.target.value.replace(/\D/g, ''))}
            placeholder={
              account?.bank_account_last4 ? `On file: ${account.bank_account_last4}` : 'e.g. 6789'
            }
            maxLength={4}
            className="min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </label>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={isPending}
          onClick={handleSubmit}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
        >
          {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          {status === 'pending' ? 'Submit for verification' : 'Resubmit details'}
        </button>
        {saved && !error && (
          <span className="text-sm text-emerald-700">Submitted — we’ll review shortly.</span>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </section>
  );
}
