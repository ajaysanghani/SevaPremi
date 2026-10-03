'use client';

import { ShoppingBag } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useCart } from '@/lib/sahayog-bazaar/cart';
import { rupees } from './ProductGrid';

// Floating cart summary shown on every /sahayog-bazaar page once checkout is enabled
// and the cart has items. Mobile-first sticky bottom bar; 44px tap target.
export function CartBar() {
  const { count, subtotalPaise } = useCart();
  if (count === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-4">
      <Link
        href="/sahayog-bazaar/cart"
        className="bg-brand-700 hover:bg-brand-800 pointer-events-auto mx-auto flex min-h-[52px] max-w-md items-center justify-between gap-4 rounded-full px-5 py-3 text-white shadow-lg transition-colors"
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <ShoppingBag size={18} aria-hidden="true" />
          {count} {count === 1 ? 'item' : 'items'}
        </span>
        <span className="text-sm font-semibold">View cart · {rupees(subtotalPaise)}</span>
      </Link>
    </div>
  );
}
