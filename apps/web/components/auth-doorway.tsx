'use client';

/**
 * AuthDoorway — one unified, passwordless entry for both /login and /join.
 *
 * Email magic-link (Supabase signInWithOtp) + Google OAuth. No passwords. The
 * same link signs an existing member in or creates a new account, so login and
 * join differ only in headline copy + the referral strip. `mode` selects copy;
 * `referrer` (join via ?ref=) renders the "X invited you" strip.
 */

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ExternalLink, Loader2, Mail, MailCheck, Sprout } from 'lucide-react';
import { Button, buttonVariants, cn } from '@sevapremi/ui';
import { createClient } from '@/lib/supabase/client';
import { buildAuthCallbackUrl } from '@/lib/auth/redirect';
import { validateNext } from '@/lib/auth/next';
import { Link } from '@/i18n/routing';

const RESEND_SECONDS = 45;

const emailSchema = z.object({
  email: z.string().trim().email(),
});
type EmailValues = z.infer<typeof emailSchema>;

type Mode = 'login' | 'join';
type Phase = 'idle' | 'sent';

/** Official Google mark — lucide has no brand logo, so this stays hand-rolled. */
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

/** Map an email domain to a "open my webmail" deep link. */
const MAIL_PROVIDERS: { test: RegExp; provider: string; url: string }[] = [
  { test: /@(gmail|googlemail)\./i, provider: 'Gmail', url: 'https://mail.google.com/mail/u/0/' },
  {
    test: /@(outlook|hotmail|live|msn)\./i,
    provider: 'Outlook',
    url: 'https://outlook.live.com/mail/0/inbox',
  },
  { test: /@(yahoo|ymail)\./i, provider: 'Yahoo Mail', url: 'https://mail.yahoo.com/' },
  { test: /@(icloud|me|mac)\./i, provider: 'iCloud Mail', url: 'https://www.icloud.com/mail' },
  {
    test: /@proton(mail)?\.|@pm\.me/i,
    provider: 'Proton Mail',
    url: 'https://mail.proton.me/u/0/',
  },
];
function mailProviderFor(email: string) {
  return MAIL_PROVIDERS.find((p) => p.test.test(email)) ?? null;
}

const CARD =
  'relative overflow-hidden rounded-3xl border border-border bg-surface-raised p-6 shadow-[0_18px_44px_-26px_rgb(var(--ink)/0.38)] sm:p-8';
const CARD_TOP_RULE =
  'absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-saffron-400 via-accent-terracotta to-brand-700';

export function AuthDoorway({
  mode,
  next,
  referrer = null,
}: {
  mode: Mode;
  next?: string;
  referrer?: { name: string } | null;
}) {
  const t = useTranslations('auth');
  const supabase = createClient();
  const safeNext = validateNext(next);

  const [phase, setPhase] = useState<Phase>('idle');
  const [sentTo, setSentTo] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [resent, setResent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);

  const { register, handleSubmit, getValues, formState } = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
    mode: 'onSubmit',
  });

  // Tick the resend cooldown down to zero.
  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setInterval(() => setResendIn((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => clearInterval(id);
  }, [resendIn]);

  // Move focus to the confirmation heading when the inbox screen appears.
  useEffect(() => {
    if (phase === 'sent') headingRef.current?.focus();
  }, [phase]);

  async function sendLink(email: string): Promise<boolean> {
    setFormError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: buildAuthCallbackUrl({ next: safeNext }),
      },
    });
    if (error) {
      const msg = error.message ?? '';
      if (error.code === 'email_address_invalid' || /invalid|not a valid/i.test(msg)) {
        setFormError(t('errors.invalidEmail'));
      } else if (error.status === 429 || /rate|too many|seconds/i.test(msg)) {
        setFormError(t('errors.rateLimited'));
      } else {
        setFormError(t('errors.generic'));
      }
      return false;
    }
    return true;
  }

  const onSubmit = handleSubmit(async ({ email }) => {
    const normalized = email.toLowerCase();
    if (await sendLink(normalized)) {
      setSentTo(normalized);
      setPhase('sent');
      setResendIn(RESEND_SECONDS);
    }
  });

  async function onResend() {
    if (resendIn > 0) return;
    setResent(false);
    const target = sentTo || getValues('email').toLowerCase();
    if (await sendLink(target)) {
      setResent(true);
      setResendIn(RESEND_SECONDS);
    }
  }

  async function onGoogle() {
    setFormError(null);
    setGoogleLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: buildAuthCallbackUrl({ next: safeNext }) },
    });
    if (error) {
      setFormError(t('errors.generic'));
      setGoogleLoading(false);
    }
  }

  const provider = sentTo ? mailProviderFor(sentTo) : null;

  return (
    <div className="bg-surface-sunken relative isolate flex min-h-[calc(100svh-var(--header-h))] items-center justify-center overflow-hidden px-4 py-10 sm:py-14">
      {/* Atmosphere — khadi base + faint weave dots + two soft brand glows. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(var(--ink)/0.045)_1px,transparent_1px)] opacity-70 [background-size:20px_20px]"
      />
      <div
        aria-hidden
        className="bg-saffron-300/25 pointer-events-none absolute -top-24 right-[-10%] h-72 w-72 rounded-full blur-[90px]"
      />
      <div
        aria-hidden
        className="bg-brand-300/20 pointer-events-none absolute bottom-[-12%] left-[-12%] h-80 w-80 rounded-full blur-[100px]"
      />

      <div className="relative mx-auto w-full max-w-md">
        {/* Wordmark */}
        <div className="mb-7 flex justify-center">
          <Link
            href="/"
            className="focus-visible:outline-ring inline-flex items-center gap-2 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span className="bg-brand-700 flex size-9 items-center justify-center rounded-xl text-white shadow-sm">
              <Sprout className="size-5" aria-hidden />
            </span>
            <span className="font-display text-heading text-ink">SevaPremi</span>
          </Link>
        </div>

        {phase === 'idle' ? (
          <>
            {/* Promise */}
            <div className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 mb-7 text-center motion-safe:duration-500">
              <h1 className="font-display text-title-lg text-ink sm:text-display">
                {mode === 'login' ? t('login.headlineLead') : t('join.headlineLead')}
                <span className="text-terracotta-700">
                  {mode === 'login' ? t('login.headlineEmph') : t('join.headlineEmph')}
                </span>
                {mode === 'login' ? t('login.headlineTail') : t('join.headlineTail')}
              </h1>
              <p className="text-body text-ink-muted mx-auto mt-3 max-w-sm">
                {mode === 'login' ? t('login.subhead') : t('join.subhead')}
              </p>
            </div>

            {/* Referral strip (join via ?ref=) */}
            {referrer ? (
              <ReferralStrip name={referrer.name} label={t('invitedBy', { name: referrer.name })} />
            ) : null}

            {/* Card */}
            <div
              className={cn(
                CARD,
                'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-700',
              )}
            >
              <span aria-hidden className={CARD_TOP_RULE} />

              <form onSubmit={onSubmit} noValidate>
                <label htmlFor="email" className="text-meta text-ink mb-1.5 block font-medium">
                  {t('emailLabel')}
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden
                    className="text-ink-muted pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2"
                  />
                  <input
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder={t('emailPlaceholder')}
                    aria-invalid={formState.errors.email ? true : undefined}
                    aria-describedby={formState.errors.email ? 'email-error' : undefined}
                    className="border-border bg-surface text-body text-ink placeholder:text-ink-muted/60 focus:border-accent-saffron focus:ring-ring/30 min-h-[52px] w-full rounded-xl border pl-11 pr-4 outline-none transition focus:ring-2"
                    {...register('email')}
                  />
                </div>
                {formState.errors.email ? (
                  <p id="email-error" role="alert" className="text-meta text-danger mt-1.5">
                    {t('errors.invalidEmail')}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  tone="primary"
                  size="lg"
                  disabled={formState.isSubmitting}
                  className="mt-3 w-full"
                >
                  {formState.isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden /> {t('sending')}
                    </>
                  ) : (
                    <>
                      <Mail className="size-4" aria-hidden /> {t('sendLink')}
                    </>
                  )}
                </Button>
              </form>

              {formError ? (
                <p role="alert" className="text-meta text-danger mt-3 text-center">
                  {formError}
                </p>
              ) : null}

              <div className="my-5 flex items-center gap-3">
                <span className="bg-border h-px flex-1" />
                <span className="text-meta text-ink-muted uppercase tracking-wider">
                  {t('orDivider')}
                </span>
                <span className="bg-border h-px flex-1" />
              </div>

              <Button
                type="button"
                variant="outline"
                tone="primary"
                size="lg"
                onClick={onGoogle}
                disabled={googleLoading}
                className="w-full"
              >
                {googleLoading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <GoogleIcon />
                )}
                {t('continueWithGoogle')}
              </Button>

              <p className="text-meta text-ink-muted mt-5 text-center">{t('trust')}</p>
              <p className="text-ink-muted/80 mt-1 text-center text-xs leading-4">{t('legal')}</p>
            </div>

            {/* Mode switch — both routes share the flow; this is for familiarity. */}
            <p className="text-meta text-ink-muted mt-6 text-center">
              {mode === 'login' ? t('switchPromptLogin') : t('switchPromptJoin')}{' '}
              <Link
                href={mode === 'login' ? '/join' : '/login'}
                className="text-brand-700 font-medium underline-offset-4 hover:underline"
              >
                {mode === 'login' ? t('switchActionLogin') : t('switchActionJoin')}
              </Link>
            </p>
          </>
        ) : (
          /* ── Check your inbox ─────────────────────────────────────────── */
          <div
            className={cn(
              CARD,
              'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 text-center motion-safe:duration-300',
            )}
          >
            <span aria-hidden className={CARD_TOP_RULE} />

            <div className="bg-brand-50 text-brand-700 motion-safe:animate-in motion-safe:zoom-in-50 mx-auto flex size-14 items-center justify-center rounded-2xl motion-safe:duration-500">
              <MailCheck className="size-7" aria-hidden />
            </div>

            <h2
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-title text-ink mt-5 outline-none"
            >
              {t('sent.title')}
            </h2>
            <p className="text-body text-ink-muted mx-auto mt-2 max-w-xs">
              {t('sent.body')} <span className="text-ink block font-medium">{sentTo}</span>
            </p>

            <div className="mt-5 flex flex-col gap-2">
              {provider ? (
                <a
                  href={provider.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' }),
                    'w-full',
                  )}
                >
                  <ExternalLink className="size-4" aria-hidden />{' '}
                  {t('sent.openProvider', { provider: provider.provider })}
                </a>
              ) : (
                <>
                  <a
                    href="https://mail.google.com/mail/u/0/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' }),
                      'w-full',
                    )}
                  >
                    <ExternalLink className="size-4" aria-hidden />{' '}
                    {t('sent.openProvider', { provider: 'Gmail' })}
                  </a>
                  <a
                    href="https://outlook.live.com/mail/0/inbox"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' }),
                      'w-full',
                    )}
                  >
                    <ExternalLink className="size-4" aria-hidden />{' '}
                    {t('sent.openProvider', { provider: 'Outlook' })}
                  </a>
                </>
              )}
            </div>

            <div className="mt-5">
              {resendIn > 0 ? (
                // aria-hidden: the ticking countdown is visual only — announcing
                // it every second would spam screen readers.
                <p className="text-meta text-ink-muted" aria-hidden="true">
                  {t('sent.resendIn', { seconds: resendIn })}
                </p>
              ) : (
                <Button type="button" variant="ghost" tone="primary" size="sm" onClick={onResend}>
                  {t('sent.resend')}
                </Button>
              )}
              {resent && resendIn > 0 ? (
                <p className="text-meta text-success mt-1" aria-live="polite">
                  {t('sent.resent')}
                </p>
              ) : null}
            </div>

            <Button
              type="button"
              variant="ghost"
              tone="primary"
              size="sm"
              onClick={() => {
                setPhase('idle');
                setResent(false);
                setFormError(null);
              }}
              className="mt-1"
            >
              <ArrowLeft className="size-4" aria-hidden /> {t('sent.wrongEmail')}
            </Button>

            {formError ? (
              <p role="alert" className="text-meta text-danger mt-3">
                {formError}
              </p>
            ) : null}

            <p className="border-border text-meta text-ink-muted mt-5 border-t pt-4">
              {t('sent.spamHint')}{' '}
              <button
                type="button"
                onClick={onGoogle}
                className="text-brand-700 font-medium underline-offset-4 hover:underline"
              >
                {t('sent.googleFallback')}
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ReferralStrip({ name, label }: { name: string; label: string }) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || '?';
  return (
    <div className="border-border bg-surface-raised/80 mb-5 flex items-center gap-3 rounded-2xl border p-3 shadow-sm">
      <span className="bg-brand-100 text-brand-800 flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
        {initials}
      </span>
      <p className="text-meta text-ink">{label}</p>
    </div>
  );
}
