import type { ReactNode } from 'react';
import { CartProvider } from '@/lib/sahayog-bazaar/cart';
import { isSahayogBazaarCheckoutEnabled } from '@/lib/sahayog-bazaar/flags';
import { CartBar } from './_components/CartBar';

// Wraps all /sahayog-bazaar routes so the catalogue, product pages and cart share one
// session cart. The floating cart bar only renders once checkout is enabled.
export default function SahayogBazaarLayout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      {children}
      {isSahayogBazaarCheckoutEnabled() ? <CartBar /> : null}
    </CartProvider>
  );
}
