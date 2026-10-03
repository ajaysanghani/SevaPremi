'use client';

import Image from 'next/image';
import { useEffect } from 'react';
import { X, LogOut, ShieldCheck, Mail, LayoutDashboard, BookOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { User } from '@supabase/supabase-js';
import { DialogPortal, useInertBackground } from './dialog-shell';
import { Link, useRouter } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/client';

function initials(user: User): string {
  const name = (user.user_metadata?.username as string | undefined) ?? user.email ?? '?';
  return name.slice(0, 2).toUpperCase();
}

export function ProfileSheet({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: User | null;
}) {
  const t = useTranslations();
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useInertBackground(open);

  if (!open) return null;

  async function handleSignOut() {
    await supabase.auth.signOut();
    onClose();
    router.refresh();
  }

  return (
    <DialogPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.profile.title')}
        className="fixed inset-0 z-[60] flex items-end justify-center"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute inset-0 bg-black/50"
        />
        <div className="relative max-h-[80vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-[rgb(var(--background))] pb-[max(env(safe-area-inset-bottom),1rem)] shadow-2xl">
          <div className="sticky top-0 flex items-center justify-between border-b border-[rgb(var(--border))] bg-[rgb(var(--background))] px-4 py-3">
            <h2 className="text-base font-semibold">{t('nav.profile.title')}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[rgb(var(--muted))]"
            >
              <X size={18} />
            </button>
          </div>

          {user ? (
            <SignedInBody user={user} onClose={onClose} onSignOut={handleSignOut} t={t} />
          ) : (
            <SignedOutBody onClose={onClose} t={t} />
          )}
        </div>
      </div>
    </DialogPortal>
  );
}

function SignedInBody({
  user,
  onClose,
  onSignOut,
  t,
}: {
  user: User;
  onClose: () => void;
  onSignOut: () => void;
  t: (k: string) => string;
}) {
  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;
  return (
    <div className="space-y-4 px-4 pt-4">
      <div className="flex items-center gap-3">
        <div className="bg-brand-700 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={initials(user)}
              width={48}
              height={48}
              className="h-12 w-12 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            initials(user)
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user.email}</p>
          <p className="flex items-center gap-1 text-xs text-[rgb(var(--muted-foreground))]">
            <Mail size={12} aria-hidden="true" />
            {user.email_confirmed_at ? 'Verified' : 'Email unverified'}
          </p>
        </div>
      </div>

      <div className="space-y-1 border-t border-[rgb(var(--border))] pt-3">
        <Link
          href="/dashboard"
          onClick={onClose}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-[rgb(var(--muted))]"
        >
          <LayoutDashboard
            size={16}
            className="text-[rgb(var(--muted-foreground))]"
            aria-hidden="true"
          />
          {t('nav.profile.dashboard')}
        </Link>
        <Link
          href="/admin/inbox"
          onClick={onClose}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-[rgb(var(--muted))]"
        >
          <ShieldCheck
            size={16}
            className="text-[rgb(var(--muted-foreground))]"
            aria-hidden="true"
          />
          {t('nav.profile.editorialInbox')}
        </Link>
        <Link
          href="/admin/stories"
          onClick={onClose}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-[rgb(var(--muted))]"
        >
          <BookOpen size={16} className="text-[rgb(var(--muted-foreground))]" aria-hidden="true" />
          Stories queue
        </Link>
      </div>

      <button
        type="button"
        onClick={onSignOut}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-[rgb(var(--border))] py-2 text-sm font-semibold hover:bg-[rgb(var(--muted))]"
      >
        <LogOut size={14} aria-hidden="true" />
        {t('nav.profile.signOut')}
      </button>
    </div>
  );
}

function SignedOutBody({ onClose, t }: { onClose: () => void; t: (k: string) => string }) {
  return (
    <div className="space-y-4 px-4 pt-4">
      <div>
        <p className="text-base font-semibold">{t('nav.profile.signedOutLead')}</p>
        <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
          {t('nav.profile.signedOutBody')}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Link
          href="/join"
          onClick={onClose}
          className="bg-brand-700 hover:bg-brand-800 w-full rounded-full px-4 py-2 text-center text-sm font-semibold text-white"
        >
          Join SevaPremi
        </Link>
        <Link
          href="/login"
          onClick={onClose}
          className="w-full rounded-full border border-[rgb(var(--border))] px-4 py-2 text-center text-sm font-semibold hover:bg-[rgb(var(--muted))]"
        >
          Log in
        </Link>
      </div>
      <Link
        href="/be-a-sevapremi"
        onClick={onClose}
        className="block py-2 text-center text-sm text-[rgb(var(--muted-foreground))] underline-offset-2 hover:underline"
      >
        Why join SevaPremi →
      </Link>
      <button
        type="button"
        onClick={onClose}
        className="block w-full py-2 text-center text-sm text-[rgb(var(--muted-foreground))]"
      >
        {t('nav.profile.continueBrowsing')}
      </button>
    </div>
  );
}
