import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { MerchantApplyForm } from './_components/MerchantApplyForm';

// Every persona can become an EcoMerchant (declare the full set per hard rule 11).
export const personas = PERSONA_KEYS;

const STATUS_COPY: Record<string, { title: string; body: string }> = {
  submitted: {
    title: 'Application received',
    body: 'Your Sahayog Bazaar merchant application is in. Our team will review it shortly — you’ll be able to list products once you’re approved.',
  },
  under_review: {
    title: 'Under review',
    body: 'Our team is reviewing your application and eco-credentials. We’ll be in touch soon.',
  },
  approved: {
    title: 'You’re approved 🎉',
    body: 'You can now list products and deposit stock at a Local SevaKendra. Your merchant console opens shortly.',
  },
  suspended: {
    title: 'Account paused',
    body: 'Your merchant account is currently paused. Please contact the Sahayog Bazaar team for details.',
  },
  rejected: {
    title: 'Not approved',
    body: 'This application wasn’t approved. If you think this is a mistake, reach out to the Sahayog Bazaar team.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const path = locale === 'en' ? '/sahayog-bazaar/sell' : `/${locale}/sahayog-bazaar/sell`;
  return {
    title: 'Sell on Sahayog Bazaar — become an EcoMerchant',
    description:
      'Apply to sell eco-friendly goods on Sahayog Bazaar. Deposit stock at a Local SevaKendra; we handle the storefront, orders and delivery, and settle you on a transparent weekly cycle.',
    alternates: {
      canonical: path,
      languages: { 'en-IN': '/sahayog-bazaar/sell', 'x-default': '/sahayog-bazaar/sell' },
    },
  };
}

export default async function SellPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  type SellMerchant = { id: string; display_name: string; status: string };
  let merchant: SellMerchant | null = null;
  if (user) {
    const { data } = await supabase
      .from('merchants')
      .select('id, display_name, status')
      .eq('owner_profile_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1);
    merchant = ((data ?? []) as SellMerchant[])[0] ?? null;
  }

  return (
    <main className="bg-[rgb(var(--background))] pb-20">
      <header className="border-b border-[rgb(var(--border))] bg-emerald-50 dark:bg-emerald-950/20">
        <div className="mx-auto max-w-2xl px-6 pb-10 pt-16 text-center sm:pt-20">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            EcoMerchant
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-emerald-900 sm:text-4xl dark:text-emerald-100">
            Sell on Sahayog Bazaar
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[rgb(var(--muted-foreground))]">
            Stock your eco-friendly goods at a Local SevaKendra. We run the storefront, orders and
            delivery — you focus on making.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-6 py-10">
        {!user ? (
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-6 text-center shadow-sm">
            <p className="text-sm text-[rgb(var(--muted-foreground))]">
              Please sign in to apply as an EcoMerchant.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Sign in
            </Link>
          </div>
        ) : merchant ? (
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-[rgb(var(--foreground))]">
              {STATUS_COPY[merchant.status]?.title ?? 'Your application'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[rgb(var(--muted-foreground))]">
              {STATUS_COPY[merchant.status]?.body ?? 'We have your application on file.'}
            </p>
            {merchant.status === 'approved' ? (
              <Link
                href="/sahayog-bazaar"
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Browse Sahayog Bazaar
              </Link>
            ) : null}
          </div>
        ) : (
          <MerchantApplyForm />
        )}

        <p className="mt-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
          New to Sahayog Bazaar?{' '}
          <Link href="/stakeholders/ecomerchant" className="font-medium text-emerald-700 underline">
            See how it works
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
