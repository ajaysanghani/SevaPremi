'use client';

import { useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { Button } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { useCart, type CartItem } from '@/lib/sahayog-bazaar/cart';

// Add-to-cart control on the product detail page. Only mounted when checkout is
// enabled (P3.9.5 flag). Shows a brief confirmation + a link to the cart.
export function AddToCartButton({ product }: { product: Omit<CartItem, 'qty'> }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <div className="mt-8 space-y-3">
      <Button
        size="lg"
        className="w-full sm:w-auto"
        onClick={() => {
          add(product, 1);
          setAdded(true);
        }}
      >
        {added ? (
          <Check size={18} aria-hidden="true" />
        ) : (
          <ShoppingBag size={18} aria-hidden="true" />
        )}
        {added ? 'Added to cart' : 'Add to cart'}
      </Button>
      {added ? (
        <p className="text-ink-muted text-sm">
          <Link href="/sahayog-bazaar/cart" className="text-primary font-medium hover:underline">
            Go to cart
          </Link>{' '}
          to add your delivery address and check out.
        </p>
      ) : null}
    </div>
  );
}
