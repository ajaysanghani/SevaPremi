'use client';

import { useMemo, useState } from 'react';
import { Loader2, Tag, X } from 'lucide-react';
import {
  computeBlueprintSplit,
  formatPaise,
  type BlueprintNgoOptionPublic,
} from '@sevapremi/validators';
import { useRouter } from '@/i18n/routing';
import {
  startBlueprintCheckout,
  verifyBlueprintPayment,
  lookupPromoCode,
} from './checkout-actions';

declare global {
  interface Window {
    Razorpay: new (opts: Record<string, unknown>) => { open(): void };
  }
}

type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type AppliedPromo = {
  code: string;
  discountPaise: number;
};

export function BlueprintCheckout({
  locale,
  blueprintContentId,
  blueprintTitle,
  pricingMode,
  pricePaise,
  minPwywPaise,
  ngoPct,
  platformPct,
  ngoOptions,
}: {
  locale: string;
  blueprintContentId: string;
  blueprintTitle: string;
  pricingMode: 'fixed' | 'pwyw';
  pricePaise: number | null;
  minPwywPaise: number | null;
  ngoPct: number;
  platformPct: number;
  ngoOptions: BlueprintNgoOptionPublic[];
}) {
  const router = useRouter();
  const minPaise = pricingMode === 'fixed' ? (pricePaise ?? 0) : (minPwywPaise ?? 0);
  const [ngoId, setNgoId] = useState(ngoOptions[0]?.stakeholder_id ?? '');
  const [amountInr, setAmountInr] = useState(String(Math.round(minPaise / 100)));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Promo state
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);

  const amountPaise = pricingMode === 'fixed' ? minPaise : Math.round(Number(amountInr) * 100);
  const amountValid = Number.isFinite(amountPaise) && amountPaise >= minPaise && amountPaise > 0;

  const split = useMemo(
    () => computeBlueprintSplit(amountValid ? amountPaise : minPaise, ngoPct, platformPct),
    [amountPaise, amountValid, minPaise, ngoPct, platformPct],
  );

  // PWYW onChange clears appliedPromo, so this is always the server-capped value.
  const discountPaise = appliedPromo?.discountPaise ?? 0;

  const buyerPaysPaise = (amountValid ? amountPaise : minPaise) - discountPaise;

  async function handleApplyPromo() {
    const code = promoInput.trim();
    if (!code) return;
    setPromoError('');
    setPromoLoading(true);
    try {
      const res = await lookupPromoCode({
        code,
        blueprint_content_id: blueprintContentId,
        designer_paise: split.designerPaise,
      });
      if (!res.ok) {
        setPromoError(res.error);
        setAppliedPromo(null);
      } else {
        setAppliedPromo({ code: code.toUpperCase(), discountPaise: res.discountPaise });
      }
    } finally {
      setPromoLoading(false);
    }
  }

  function handleRemovePromo() {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError('');
  }

  async function handleBuy() {
    setError('');
    if (!ngoId) {
      setError('Please choose an NGO to support.');
      return;
    }
    if (!amountValid) {
      setError(`Enter at least ${formatPaise(minPaise)}.`);
      return;
    }
    setLoading(true);
    try {
      const res = await startBlueprintCheckout({
        blueprint_content_id: blueprintContentId,
        ngo_stakeholder_id: ngoId,
        amount_paise: amountValid ? amountPaise : minPaise,
        promo_code: appliedPromo?.code,
      });
      if (!res.ok) {
        setError(res.error);
        setLoading(false);
        return;
      }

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
        key: res.keyId,
        amount: res.amountPaise,
        currency: 'INR',
        order_id: res.razorpayOrderId,
        name: 'SevaPremi',
        description: `Blueprint — ${blueprintTitle}`,
        theme: { color: '#312e81' },
        handler: async (response: RazorpaySuccess) => {
          await verifyBlueprintPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          router.refresh();
        },
        modal: { ondismiss: () => setLoading(false) },
      });
      rzp.open();
    } catch (err) {
      console.error(err);
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="mt-3 space-y-3 border-t border-amber-200/60 pt-3">
      {/* NGO picker — the chosen NGO receives {ngoPct}% as an 80G-eligible donation */}
      <div>
        <label
          htmlFor="bp-ngo"
          className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-900"
        >
          Support an NGO ({ngoPct}% of your purchase)
        </label>
        <select
          id="bp-ngo"
          value={ngoId}
          onChange={(e) => setNgoId(e.target.value)}
          className="min-h-[44px] w-full rounded-md border border-amber-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        >
          {ngoOptions.map((n) => (
            <option key={n.stakeholder_id} value={n.stakeholder_id}>
              {n.name}
            </option>
          ))}
        </select>
      </div>

      {pricingMode === 'pwyw' && (
        <div>
          <label
            htmlFor="bp-amount"
            className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-900"
          >
            Your contribution (₹, min {formatPaise(minPaise)})
          </label>
          <input
            id="bp-amount"
            type="number"
            inputMode="numeric"
            min={Math.round(minPaise / 100)}
            value={amountInr}
            onChange={(e) => {
              setAmountInr(e.target.value);
              // Invalidate applied promo so it re-validates at checkout with the
              // new amount; the server re-caps the discount correctly.
              setAppliedPromo(null);
              setPromoError('');
            }}
            className="min-h-[44px] w-40 rounded-md border border-amber-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
      )}

      {/* Promo code input */}
      {appliedPromo ? (
        <div className="flex items-center gap-2 rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
          <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="flex-1 font-medium">{appliedPromo.code}</span>
          <span className="font-semibold">−{formatPaise(discountPaise)}</span>
          <button
            type="button"
            onClick={handleRemovePromo}
            aria-label="Remove promo code"
            className="ml-1 rounded p-0.5 hover:bg-green-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div>
          <label
            htmlFor="bp-promo"
            className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-900"
          >
            Promo code (optional)
          </label>
          <div className="flex gap-2">
            <input
              id="bp-promo"
              type="text"
              placeholder="e.g. SEVA20"
              value={promoInput}
              onChange={(e) => {
                setPromoInput(e.target.value.toUpperCase());
                setPromoError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleApplyPromo();
                }
              }}
              className="min-h-[44px] flex-1 rounded-md border border-amber-200 px-3 py-2 text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="button"
              onClick={() => void handleApplyPromo()}
              disabled={promoLoading || !promoInput.trim()}
              className="inline-flex min-h-[44px] items-center rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500 disabled:opacity-50"
            >
              {promoLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                'Apply'
              )}
            </button>
          </div>
          {promoError && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {promoError}
            </p>
          )}
        </div>
      )}

      {/* Transparent split preview */}
      <dl className="rounded-md bg-white/70 p-2 text-xs text-amber-900">
        <div className="flex justify-between">
          <dt>Designer</dt>
          <dd className="font-medium">
            {discountPaise > 0 ? (
              <>
                <span className="mr-1 line-through opacity-50">
                  {formatPaise(split.designerPaise)}
                </span>
                {formatPaise(split.designerPaise - discountPaise)}
              </>
            ) : (
              formatPaise(split.designerPaise)
            )}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt>NGO (80G)</dt>
          <dd className="font-medium">{formatPaise(split.ngoPaise)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>SevaPremi</dt>
          <dd className="font-medium">{formatPaise(split.platformPaise)}</dd>
        </div>
        {discountPaise > 0 && (
          <div className="mt-1 flex justify-between border-t border-amber-200/60 pt-1 font-semibold text-green-700">
            <dt>You save</dt>
            <dd>−{formatPaise(discountPaise)}</dd>
          </div>
        )}
      </dl>

      <button
        type="button"
        onClick={handleBuy}
        disabled={loading}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md bg-indigo-900 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {loading ? 'Opening checkout…' : `Unlock for ${formatPaise(buyerPaysPaise)}`}
      </button>
      <p className="text-[11px] text-amber-700/70">
        One-time purchase · non-refundable digital good. Paid directly via Razorpay; SevaPremi never
        holds your payment.
      </p>
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
