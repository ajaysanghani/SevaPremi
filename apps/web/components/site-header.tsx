'use client';

import Image from 'next/image';
import { Search, LogOut, LayoutDashboard } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Link, useRouter } from '@/i18n/routing';
import { cn } from '@sevapremi/ui';
import { LocationPicker } from './location-picker';
import { TopNavBar } from './top-nav-bar';
import { SearchOverlay } from './search-overlay';
import { createClient } from '@/lib/supabase/client';
import { useScrollDirection } from '@/lib/hooks/use-scroll-direction';

function initials(user: User): string {
  const name = (user.user_metadata?.username as string | undefined) ?? user.email ?? '?';
  return name.slice(0, 2).toUpperCase();
}

function AuthCluster() {
  const router = useRouter();
  const supabase = createClient();
  // ISR-safe: the logged-out CTA is the static default so it ships in the
  // prerendered HTML (correct for crawlers + the logged-out majority, no
  // pop-in / layout shift). The avatar swaps in client-side only once a
  // session is confirmed. Reading auth server-side here would force dynamic
  // rendering of every route and regress LCP — see plan §C4.
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    setOpen(false);
    router.refresh();
  }

  if (!user) {
    return (
      <>
        <Link
          href="/login"
          className="hidden rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-[rgb(var(--muted))] md:inline-flex"
        >
          Log in
        </Link>
        <Link
          href="/join"
          className="bg-brand-700 hover:bg-brand-800 hidden rounded-full px-4 py-1.5 text-sm font-semibold text-white md:inline-flex"
        >
          Join
        </Link>
      </>
    );
  }

  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;

  return (
    <div className="relative hidden md:block" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="hover:bg-brand-800/10 flex h-11 w-11 items-center justify-center rounded-full"
      >
        <span className="bg-brand-700 flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-xs font-semibold text-white">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={initials(user)}
              width={32}
              height={32}
              className="h-8 w-8 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            initials(user)
          )}
        </span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] py-1 text-sm shadow-lg"
        >
          <div className="px-4 py-2 text-xs text-[rgb(var(--muted-foreground))]">{user.email}</div>
          <Link
            href="/dashboard"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-[rgb(var(--muted))]"
          >
            <LayoutDashboard size={14} /> Dashboard
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-[rgb(var(--muted))]"
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const [searchOpen, setSearchOpen] = useState(false);
  const scrollDir = useScrollDirection();
  const navHidden = scrollDir === 'down';

  // Toggle data-nav-hidden on <html> so the CSS @media rule (max-width: 767px)
  // can collapse --header-h to Row 1 only without touching the desktop value.
  useEffect(() => {
    if (navHidden) {
      document.documentElement.setAttribute('data-nav-hidden', '');
    } else {
      document.documentElement.removeAttribute('data-nav-hidden');
    }
  }, [navHidden]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-[rgb(var(--border))] bg-[rgb(var(--background))]">
        {/* Row 1 — logo, location, search, auth. Single row at every breakpoint. */}
        <div className="flex h-12 items-center gap-2 px-3 md:h-14">
          <Link href="/" aria-label="SevaPremi home" className="shrink-0">
            <Image
              src="/brand/sevapremi-logo.png"
              alt="SevaPremi"
              width={400}
              height={100}
              priority
              className="h-8 w-auto md:h-9"
            />
          </Link>

          <div className="shrink-0">
            <LocationPicker />
          </div>

          {/* Top nav inline on md+ (priority items + "More"); on mobile it
              renders as its own scrollable row below. */}
          <div className="hidden flex-1 md:flex">
            <TopNavBar collapse />
          </div>

          {/* Spacer that only matters on mobile (no inline nav). */}
          <div className="flex-1 md:hidden" />

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[rgb(var(--muted))]"
          >
            <Search size={18} />
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <AuthCluster />
          </div>
        </div>

        {/* Row 2 — nav strip on mobile only. Slides away on scroll-down, reveals
            on scroll-up. Border lives inside the inner div so it collapses with
            the content (outer div's overflow-hidden clips it to 0). */}
        <div
          aria-hidden={navHidden}
          className={cn(
            'overflow-hidden md:hidden',
            'ease-in-out motion-safe:transition-[max-height] motion-safe:duration-200',
            navHidden ? 'max-h-0' : 'max-h-14',
          )}
        >
          <div className="border-t border-[rgb(var(--border))] px-2 py-1">
            <TopNavBar showIcons />
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
