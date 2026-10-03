'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';

declare global {
  interface Window {
    Razorpay: new (opts: Record<string, unknown>) => { open(): void };
  }
}

type Props = { locale: string; email: string; name: string };

export function CheckoutButton({ locale, email, name }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/razorpay/create-order', { method: 'POST' });
      const data: {
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      } = await res.json();

      if (!res.ok || !data.orderId) {
        setError(data.error ?? 'Could not start checkout. Try again.');
        setLoading(false);
        return;
      }

      // Load Razorpay script if not already present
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
        key: data.keyId,
        amount: data.amount,
        currency: data.currency ?? 'INR',
        order_id: data.orderId,
        name: 'SevaPremi',
        description: 'Base membership — ₹365/year',
        prefill: { email, name },
        theme: { color: '#16a34a' },
        handler: () => {
          router.push(`/${locale}/membership/success` as never);
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      });

      rzp.open();
    } catch (err) {
      console.error(err);
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleCheckout}
        disabled={loading}
        className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl px-6 py-3 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {loading ? 'Opening checkout…' : 'Subscribe — ₹365/year'}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
