import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { EmptyStateCoach } from '@sevapremi/ui';
import { createClient } from '@/lib/supabase/server';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';
import { CartView } from './_components/CartView';

export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Your cart — Sahayog Bazaar',
  robots: { index: false, follow: false },
};

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  if (!isSahayogBazaarCheckoutEnabled()) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16">
        <h1 className="text-ink font-display text-title text-center font-bold tracking-tight">
          Your cart
        </h1>
        <div className="mt-6">
          <EmptyStateCoach
            message="Sahayog Bazaar checkout opens soon. Save the goods you love — they'll be here when it does."
            ctaLabel="Browse Sahayog Bazaar"
            ctaHref="/sahayog-bazaar"
          />
        </div>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let prefillName = '';
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle();
    prefillName = (profile as { display_name: string | null } | null)?.display_name ?? '';
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="text-ink font-display text-title font-bold tracking-tight">Your cart</h1>
      <CartView locale={locale} isSignedIn={!!user} prefillName={prefillName} />
    </main>
  );
}
