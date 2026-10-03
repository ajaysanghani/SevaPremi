'use client';

import { useState, useTransition } from 'react';
import { useRouter, Link } from '@/i18n/routing';
import { rupees } from '../../_components/ProductGrid';
import { setProductStatus } from '../actions';

export type MerchantProduct = {
  id: string;
  slug: string;
  title: string;
  status: string;
  price_paise: number;
  unit: string;
};

const STATUS_CLASSES: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  pending_review: 'bg-amber-100 text-amber-900',
  active: 'bg-emerald-100 text-emerald-900',
  rejected: 'bg-rose-100 text-rose-900',
  archived: 'bg-gray-100 text-gray-700',
};

const BTN =
  'inline-flex min-h-[36px] items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

export function MerchantProductList({ products }: { products: MerchantProduct[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function act(id: string, next: 'pending_review' | 'draft') {
    setError('');
    startTransition(async () => {
      const result = await setProductStatus(id, next);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  if (products.length === 0) {
    return (
      <p className="rounded-xl border border-[rgb(var(--border))] p-6 text-center text-sm text-[rgb(var(--muted-foreground))]">
        No products yet — add your first one above.
      </p>
    );
  }

  return (
    <div>
      {error ? (
        <p role="alert" className="mb-3 text-sm text-rose-600">
          {error}
        </p>
      ) : null}
      <ul className="divide-y divide-[rgb(var(--border))]">
        {products.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-[rgb(var(--foreground))]">{p.title}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    STATUS_CLASSES[p.status] ?? 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {p.status.replace('_', ' ')}
                </span>
              </div>
              <div className="text-xs text-[rgb(var(--muted-foreground))]">
                {rupees(p.price_paise)} / {p.unit}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {p.status === 'draft' ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => act(p.id, 'pending_review')}
                  className={`${BTN} bg-emerald-700 text-white outline-emerald-400 hover:bg-emerald-800`}
                >
                  Submit for review
                </button>
              ) : null}
              {p.status === 'active' ? (
                <>
                  <Link
                    href={`/sahayog-bazaar/${p.slug}`}
                    className={`${BTN} border border-[rgb(var(--border))] text-[rgb(var(--foreground))] outline-emerald-400 hover:bg-[rgb(var(--muted))]`}
                  >
                    View
                  </Link>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => act(p.id, 'draft')}
                    className={`${BTN} border border-[rgb(var(--border))] text-[rgb(var(--foreground))] outline-amber-400 hover:bg-[rgb(var(--muted))]`}
                  >
                    Unpublish
                  </button>
                </>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
