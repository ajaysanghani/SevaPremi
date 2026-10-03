'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import { buildAuthCallbackUrl } from '@/lib/auth/redirect';
import { Link } from '@/i18n/routing';

type Mode = 'request' | 'update';

export function ResetPasswordForm() {
  const t = useTranslations('resetPassword');
  const supabase = createClient();

  const [mode, setMode] = useState<Mode>('request');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('update');
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && new URLSearchParams(window.location.search).get('type') === 'recovery') {
        setMode('update');
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: buildAuthCallbackUrl({ next: '/reset-password?type=recovery' }),
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setDone(true);
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setDone(true);
  }

  return (
    <div className="mx-auto w-full max-w-md px-6 py-12">
      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">
          {mode === 'update' ? t('newPasswordTitle') : t('title')}
        </h1>

        {mode === 'request' && !done && (
          <>
            <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">{t('requestBody')}</p>
            <form onSubmit={handleRequest} className="mt-6 space-y-4">
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                className="focus:border-brand-500 w-full rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-3 text-sm outline-none focus:bg-[rgb(var(--background))]"
              />
              <button
                type="submit"
                disabled={loading || !email}
                className="bg-brand-700 hover:bg-brand-800 w-full rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {loading ? t('sending') : t('sendLink')}
              </button>
            </form>
          </>
        )}

        {mode === 'update' && !done && (
          <form onSubmit={handleUpdate} className="mt-6 space-y-4">
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('newPasswordPlaceholder')}
              className="focus:border-brand-500 w-full rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-3 text-sm outline-none focus:bg-[rgb(var(--background))]"
            />
            <button
              type="submit"
              disabled={loading || password.length < 8}
              className="bg-brand-700 hover:bg-brand-800 w-full rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {loading ? t('saving') : t('save')}
            </button>
          </form>
        )}

        {done && (
          <div className="border-brand-200 bg-brand-50 text-brand-900 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-100 mt-6 rounded-xl border p-4 text-sm">
            {mode === 'update' ? t('saved') : t('sent')}
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <p className="mt-6 text-center text-sm">
          <Link href="/login" className="text-brand-700 font-medium hover:underline">
            {t('back')}
          </Link>
        </p>
      </div>
    </div>
  );
}
