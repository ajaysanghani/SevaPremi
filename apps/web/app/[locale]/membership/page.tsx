import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { CheckCircle2, Star, Users, Zap } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { createClient } from '@/lib/supabase/server';
import { CheckoutButton } from './_components/CheckoutButton';

export const dynamic = 'force-dynamic';
export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Membership — SevaPremi',
  description: 'Join SevaPremi for ₹365/year — access Action Circles, Local Circles, and more.',
  robots: { index: true, follow: true },
};

const FEATURES = [
  { icon: Users, text: 'Create and lead Action Circles' },
  { icon: Star, text: 'Join Local Circles in your neighbourhood' },
  { icon: Zap, text: 'Earn SevaPoints by inviting friends' },
  { icon: CheckCircle2, text: 'Track progress and record impact' },
];

const TIER_ID = 'f0000000-0000-0000-0000-000000000001';

export default async function MembershipPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login?next=/${locale}/membership`);
  }

  // Load profile for prefill
  const { data: profile } = await supabase
    .from('profiles')
    .select('username, display_name')
    .eq('id', user.id)
    .single();

  const displayName =
    (profile?.display_name as string | null) ?? (profile?.username as string | null) ?? '';

  // Check current subscription
  const now = new Date().toISOString();
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('status, current_period_end')
    .eq('profile_id', user.id)
    .eq('tier_id', TIER_ID)
    .eq('status', 'active')
    .gt('current_period_end', now)
    .maybeSingle();

  const isActive = !!subscription;
  const expiresAt = subscription?.current_period_end
    ? new Date(subscription.current_period_end as string).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <header className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[rgb(var(--foreground))] sm:text-4xl">
          SevaPremi Membership
        </h1>
        <p className="mt-3 text-base text-[rgb(var(--muted-foreground))]">
          One community. One price. Everything included.
        </p>
      </header>

      <div className="mt-10 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-8 shadow-sm">
        {/* Tier price */}
        <div className="text-center">
          <p className="text-5xl font-extrabold tracking-tight text-[rgb(var(--foreground))]">
            ₹365
          </p>
          <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">per year · auto-renews</p>
        </div>

        {/* Features */}
        <ul className="mt-8 space-y-3">
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <Icon size={18} className="text-brand-600 shrink-0" aria-hidden="true" />
              <span className="text-sm text-[rgb(var(--foreground))]">{text}</span>
            </li>
          ))}
        </ul>

        {/* CTA / status */}
        <div className="mt-8">
          {isActive ? (
            <div className="rounded-xl bg-emerald-50 px-5 py-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <CheckCircle2 size={18} aria-hidden="true" />
                You&apos;re an active member
              </p>
              {expiresAt && <p className="mt-1 text-xs text-emerald-600">Renews on {expiresAt}</p>}
            </div>
          ) : (
            <CheckoutButton locale={locale} email={user.email ?? ''} name={displayName} />
          )}
        </div>

        <p className="mt-4 text-center text-xs text-[rgb(var(--muted-foreground))]">
          Secure payments via Razorpay · 7-day refund policy
        </p>
      </div>
    </div>
  );
}
