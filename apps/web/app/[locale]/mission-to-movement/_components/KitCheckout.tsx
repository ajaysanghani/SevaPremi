'use client';

import { useEffect, useRef, useState } from 'react';
import { Button, buttonVariants } from '@sevapremi/ui';
import { CONTACT_EMAIL } from '@/lib/constants';
import {
  KIT_NAME,
  KIT_PRICE_INR,
  type OrderResponse,
  type SubmitResponse,
  type VerifyResponse,
} from '@/lib/mission/kit';
import { useMissionTrack } from './analytics';

type CheckoutResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: 'payment.failed', handler: () => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

/** Loaded only when someone chooses to pay, so other visitors never contact Razorpay. */
function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Razorpay checkout did not load'));
    };
    document.head.append(script);
  });
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`/api/mission/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(res.status === 401 ? 'expired' : 'failed');
  return (await res.json()) as T;
}

type State =
  | 'ready'
  | 'opening'
  | 'paying'
  | 'checking'
  | 'pending'
  | 'closed'
  | 'error'
  | 'expired';

const NOTES: Partial<Record<State, string>> = {
  checking: 'Checking your payment. Please keep this page open.',
  pending:
    'Your bank has not confirmed the payment yet. Wait a minute, then check again. If you close this page, we will email the download link once it is confirmed.',
  closed:
    'The payment window was closed. If you have already paid, press the button again: we will find your payment and you will not be charged twice.',
  error:
    'We could not complete that step. Press the button to try again. If you have already paid, we will find your payment and you will not be charged twice.',
  expired: 'This payment session has expired. Please fill in the form again to buy the kit.',
};

export function KitCheckout({
  locale,
  saved,
  prefill,
  onRestart,
}: {
  locale: string;
  saved: SubmitResponse;
  prefill: { name?: string; email?: string; contact?: string };
  onRestart: () => void;
}) {
  const track = useMissionTrack(locale);
  const [state, setState] = useState<State>('ready');
  const [downloadUrl, setDownloadUrl] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), [downloadUrl]);

  function onError(error: unknown) {
    setState(error instanceof Error && error.message === 'expired' ? 'expired' : 'error');
    track('mission_payment_failed', { reason: 'request' });
  }

  function complete(url: string) {
    setDownloadUrl(url);
    track('mission_payment_succeeded');
  }

  async function verify(result: CheckoutResult) {
    setState('checking');
    try {
      const response = await post<VerifyResponse>('verify', {
        token: saved.token,
        orderId: result.razorpay_order_id,
        paymentId: result.razorpay_payment_id,
        signature: result.razorpay_signature,
      });
      if (response.state === 'paid') complete(response.downloadUrl);
      else setState('pending');
    } catch (error) {
      onError(error);
    }
  }

  async function pay() {
    setState('opening');
    try {
      const [order] = await Promise.all([
        post<OrderResponse>('order', { token: saved.token }),
        loadCheckout(),
      ]);
      if (order.state === 'paid') {
        complete(order.downloadUrl);
        return;
      }
      if (!window.Razorpay) throw new Error('failed');
      const checkout = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'SevaPremi',
        description: KIT_NAME,
        prefill,
        theme: { color: '#176865' },
        handler: verify,
        modal: {
          // Razorpay also closes its window after success, when a check is already running.
          ondismiss: () => setState((s) => (s === 'paying' ? 'closed' : s)),
        },
      });
      checkout.on('payment.failed', () => track('mission_payment_failed', { reason: 'declined' }));
      checkout.open();
      setState('paying');
      track('mission_payment_initiated');
    } catch (error) {
      onError(error);
    }
  }

  const headingClass =
    'font-display text-title sm:text-title-lg text-ink font-bold focus:outline-none';

  if (downloadUrl) {
    return (
      <div>
        <h3 ref={heading} tabIndex={-1} className={headingClass}>
          Payment confirmed. Your Starter Kit is ready.
        </h3>
        <p className="text-ink mt-3 text-base leading-relaxed">
          Download it now. We also send the link to your email address. If it does not arrive, look
          in your spam folder or write to {CONTACT_EMAIL}.
        </p>
        <a
          href={downloadUrl}
          onClick={() => track('mission_pdf_downloaded')}
          className={buttonVariants({ size: 'lg', className: 'mt-6' })}
        >
          Download your Starter Kit
        </a>
      </div>
    );
  }

  const busy = state === 'opening' || state === 'paying' || state === 'checking';

  return (
    <div>
      <h3 ref={heading} tabIndex={-1} className={headingClass}>
        Your mission is saved.
      </h3>
      <p className="text-ink mt-3 text-base leading-relaxed">
        Thank you for putting it into words. That is already the first step.
      </p>

      {saved.checkoutOpen ? (
        <>
          <p className="text-ink mt-5 text-base leading-relaxed">
            The {KIT_NAME} takes you through all seven foundations, from your WHY to a first 90-day
            plan. It costs ₹{KIT_PRICE_INR}, paid once.
          </p>
          <div aria-live="polite">
            {NOTES[state] ? (
              <p className="bg-saffron-50 text-ink ring-saffron-600/40 mt-5 rounded-lg p-4 text-base ring-1">
                {NOTES[state]}
              </p>
            ) : null}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {state === 'expired' ? null : (
              <Button size="lg" onClick={pay} disabled={busy}>
                {state === 'opening'
                  ? 'Opening payment…'
                  : state === 'checking'
                    ? 'Checking payment…'
                    : state === 'pending'
                      ? 'Check again'
                      : `Get Your Starter Kit – ₹${KIT_PRICE_INR}`}
              </Button>
            )}
            <Button variant="ghost" tone="indigo" size="lg" onClick={onRestart} disabled={busy}>
              Share another mission
            </Button>
          </div>
          <p className="text-ink-muted mt-4 text-sm">
            Payment is handled by Razorpay. We never see your card or UPI details.
          </p>
        </>
      ) : (
        <>
          <p className="text-ink mt-5 text-base leading-relaxed">
            Online payment for the Starter Kit is not open yet. Please come back for it soon.
          </p>
          <Button variant="outline" tone="indigo" size="lg" onClick={onRestart} className="mt-6">
            Share another mission
          </Button>
        </>
      )}
    </div>
  );
}
