'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

export function WaitlistForm({ topic }: { topic: string }) {
  const t = useTranslations('waitlist');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'ok' | 'error'>('idle');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('submitting');
    const data = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), topic }),
      });
      setStatus(res.ok ? 'ok' : 'error');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'ok') {
    return <p className="text-brand-600 text-sm">{t('success')}</p>;
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center"
    >
      <input
        type="email"
        name="email"
        required
        placeholder={t('placeholder')}
        className="w-full max-w-sm rounded-full border border-[rgb(var(--border))] bg-transparent px-4 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={status === 'submitting'}
        className="bg-brand-600 hover:bg-brand-700 rounded-full px-5 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {status === 'submitting' ? t('submitting') : t('cta')}
      </button>
      {status === 'error' && <p className="mt-2 text-xs text-red-600">{t('error')}</p>}
    </form>
  );
}
