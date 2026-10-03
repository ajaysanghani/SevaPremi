'use client';

import { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button, EmptyStateCoach } from '@sevapremi/ui';
import { useRouter } from '@/i18n/routing';
import { useCart } from '@/lib/sahayog-bazaar/cart';
import { rupees } from '@/lib/sahayog-bazaar/format';
import { startCheckout, verifyPayment } from '../actions';

declare global {
  interface Window {
    Razorpay: new (opts: Record<string, unknown>) => { open(): void };
  }
}

type Props = { locale: string; isSignedIn: boolean; prefillName: string };

// Drop-ship checkout (ADR 012): one cart, delivery to the buyer's doorstep, no
// Kendra and no serviceability step. SevaPremi collects prepaid (Razorpay) and
// settles merchants out of band.
export function CartView({ locale, isSignedIn, prefillName }: Props) {
  const { items, setQty, remove, subtotalPaise, clear } = useCart();
  const router = useRouter();

  const [name, setName] = useState(prefillName);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  if (items.length === 0) {
    return (
      <div className="mt-8">
        <EmptyStateCoach
          message="Your cart is empty. Every order here puts money straight into a maker's hands — start with one good thing."
          ctaLabel="Browse Sahayog Bazaar"
          ctaHref="/sahayog-bazaar"
        />
      </div>
    );
  }

  // 3PL delivery fee is billed later (ADR 012 open #2/#3); 0 at launch.
  const estimatedTotal = subtotalPaise;

  async function onPay() {
    setError(null);
    if (!isSignedIn) {
      router.push(`/${locale}/login?next=/${locale}/sahayog-bazaar/cart` as never);
      return;
    }
    setPaying(true);

    const result = await startCheckout({
      fulfillmentMethod: 'delivery',
      contactName: name,
      contactPhone: phone,
      shippingAddress: address,
      items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
    });

    if (!result.ok) {
      setError(result.error);
      setPaying(false);
      return;
    }

    try {
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Failed to load Razorpay'));
          document.head.appendChild(s);
        });
      }
      const rzp = new window.Razorpay({
        key: result.keyId,
        amount: result.amountPaise,
        currency: 'INR',
        order_id: result.razorpayOrderId,
        name: 'Sahayog Bazaar',
        description: `Order ${result.orderNo}`,
        prefill: { name, contact: phone },
        theme: { color: '#0F766E' },
        handler: (response: {
          razorpay_payment_id?: string;
          razorpay_order_id?: string;
          razorpay_signature?: string;
        }) => {
          // Confirm server-side immediately (don't wait on the webhook). The
          // webhook stays a backstop; sevashop_record_payment is idempotent.
          void verifyPayment({
            razorpayOrderId: response.razorpay_order_id ?? result.razorpayOrderId,
            razorpayPaymentId: response.razorpay_payment_id ?? '',
            razorpaySignature: response.razorpay_signature ?? '',
          }).finally(() => {
            clear();
            router.push(`/${locale}/sahayog-bazaar/me/orders/${result.orderNo}` as never);
          });
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rzp.open();
    } catch (err) {
      console.error(err);
      setError('Could not open payment. Please try again.');
      setPaying(false);
    }
  }

  return (
    <div className="mt-6 space-y-8">
      {/* Items */}
      <ul className="divide-border border-border divide-y rounded-2xl border">
        {items.map((i) => (
          <li key={i.productId} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-ink truncate text-sm font-medium">{i.title}</p>
              <p className="text-ink-muted text-xs">
                {rupees(i.pricePaise)} / {i.unit}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`Decrease quantity of ${i.title}`}
                onClick={() => setQty(i.productId, i.qty - 1)}
                className="border-border text-ink flex h-11 w-11 items-center justify-center rounded-lg border"
              >
                <Minus size={14} aria-hidden="true" />
              </button>
              <span className="text-ink w-8 text-center text-sm font-medium">{i.qty}</span>
              <button
                type="button"
                aria-label={`Increase quantity of ${i.title}`}
                onClick={() => setQty(i.productId, i.qty + 1)}
                className="border-border text-ink flex h-11 w-11 items-center justify-center rounded-lg border"
              >
                <Plus size={14} aria-hidden="true" />
              </button>
            </div>
            <span className="text-ink w-20 text-right text-sm font-semibold">
              {rupees(i.pricePaise * i.qty)}
            </span>
            <button
              type="button"
              aria-label={`Remove ${i.title}`}
              onClick={() => remove(i.productId)}
              className="text-danger hover:bg-danger/10 flex h-11 w-11 items-center justify-center rounded-lg"
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      {/* Deliver to */}
      <div className="space-y-3">
        <p className="text-ink text-sm font-semibold">Deliver to</p>
        <div>
          <label htmlFor="name" className="text-ink text-sm font-medium">
            Contact name
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border-border bg-surface text-ink mt-1 min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="phone" className="text-ink text-sm font-medium">
            Mobile number
          </label>
          <input
            id="phone"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile"
            className="border-border bg-surface text-ink mt-1 min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="address" className="text-ink text-sm font-medium">
            Delivery address
          </label>
          <textarea
            id="address"
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House / flat, street, landmark, area, pincode"
            className="border-border bg-surface text-ink mt-1 w-full rounded-xl border px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Summary */}
      <div className="border-border rounded-2xl border p-4 text-sm">
        <div className="text-ink-muted flex justify-between py-1">
          <span>Subtotal</span>
          <span>{rupees(subtotalPaise)}</span>
        </div>
        <div className="border-border text-ink mt-2 flex justify-between border-t pt-2 text-base font-semibold">
          <span>Total</span>
          <span>{rupees(estimatedTotal)}</span>
        </div>
        <p className="text-ink-muted mt-1 text-xs">
          Delivery and any taxes are shown in the payment window before you pay.
        </p>
      </div>

      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}

      <Button size="lg" className="w-full" onClick={onPay} disabled={paying}>
        {paying ? 'Opening payment…' : isSignedIn ? 'Place order' : 'Sign in to check out'}
      </Button>
    </div>
  );
}
