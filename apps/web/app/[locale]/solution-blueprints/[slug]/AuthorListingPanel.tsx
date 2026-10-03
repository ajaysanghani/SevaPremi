'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import {
  BLUEPRINT_LISTING_PRICING_MODES,
  NGO_PCT_MIN,
  NGO_PCT_MAX_AT_DEFAULT_PLATFORM,
  PLATFORM_PCT_DEFAULT,
  computeDesignerPct,
  type BlueprintListingPublic,
} from '@sevapremi/validators';
import { upsertListing } from './listing-actions';

type PricingMode = (typeof BLUEPRINT_LISTING_PRICING_MODES)[number];

function priceToPaise(inr: string): number | undefined {
  const n = parseFloat(inr);
  if (isNaN(n) || n <= 0) return undefined;
  return Math.round(n * 100);
}

export function AuthorListingPanel({
  blueprintContentId,
  blueprintSlug,
  locale,
  listing,
}: {
  blueprintContentId: string;
  blueprintSlug: string;
  locale: string;
  listing: BlueprintListingPublic | null;
}) {
  const [mode, setMode] = useState<PricingMode>(listing?.pricing_mode ?? 'free');
  const [priceInr, setPriceInr] = useState(
    listing?.price_paise ? String(listing.price_paise / 100) : '',
  );
  const [minPriceInr, setMinPriceInr] = useState(
    listing?.min_pwyw_paise ? String(listing.min_pwyw_paise / 100) : '',
  );
  const [ngoPct, setNgoPct] = useState(listing?.ngo_pct ?? 10);
  const [promoOptIn, setPromoOptIn] = useState(listing?.promo_opt_in ?? false);
  const [saveAsDraft, setSaveAsDraft] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const designerPct = computeDesignerPct(ngoPct, PLATFORM_PCT_DEFAULT);

  function handleSubmit(asDraft: boolean) {
    setError('');
    setSaved(false);
    setSaveAsDraft(asDraft);
    startTransition(async () => {
      const result = await upsertListing(blueprintContentId, blueprintSlug, locale, {
        pricing_mode: mode,
        price_paise: mode === 'fixed' ? priceToPaise(priceInr) : undefined,
        min_pwyw_paise: mode === 'pwyw' ? priceToPaise(minPriceInr) : undefined,
        ngo_pct: ngoPct,
        promo_opt_in: promoOptIn,
        status: asDraft ? 'draft' : 'active',
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
    });
  }

  return (
    <div className="mb-8 rounded-lg border border-indigo-100 bg-indigo-50/40 p-4">
      <h2 className="mb-1 text-sm font-semibold text-indigo-900">Listing &amp; Pricing</h2>
      <p className="mb-4 text-xs text-indigo-700/80">
        Set how buyers access this Blueprint. Free sections (Problem Dossier, approach) are always
        public.
      </p>

      {/* Pricing mode */}
      <fieldset className="mb-4">
        <legend className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
          Pricing Mode
        </legend>
        <div className="flex flex-wrap gap-3">
          {BLUEPRINT_LISTING_PRICING_MODES.map((m) => (
            <label key={m} className="flex cursor-pointer items-center gap-1.5 text-sm">
              <input
                type="radio"
                name="pricing_mode"
                value={m}
                checked={mode === m}
                onChange={() => setMode(m)}
                className="accent-indigo-900"
              />
              {m === 'free' ? 'Free' : m === 'fixed' ? 'Fixed Price' : 'Pay What You Wish'}
            </label>
          ))}
        </div>
      </fieldset>

      {/* Fixed price input */}
      {mode === 'fixed' && (
        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-gray-600" htmlFor="price_inr">
            Price (₹ INR)
          </label>
          <input
            id="price_inr"
            type="number"
            min={1}
            step={1}
            value={priceInr}
            onChange={(e) => setPriceInr(e.target.value)}
            placeholder="e.g. 500"
            className="w-40 rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>
      )}

      {/* PWYW floor input */}
      {mode === 'pwyw' && (
        <div className="mb-4">
          <label className="mb-1 block text-xs font-medium text-gray-600" htmlFor="min_price_inr">
            Minimum Price (₹ INR)
          </label>
          <input
            id="min_price_inr"
            type="number"
            min={1}
            step={1}
            value={minPriceInr}
            onChange={(e) => setMinPriceInr(e.target.value)}
            placeholder="e.g. 100"
            className="w-40 rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>
      )}

      {/* Revenue split */}
      {mode !== 'free' && (
        <div className="mb-4 rounded-md border border-gray-100 bg-white/60 p-3 text-xs">
          <p className="mb-2 font-medium text-gray-600">Revenue Split</p>
          <div className="mb-1 flex items-center gap-2">
            <label htmlFor="ngo_pct" className="w-28 text-gray-500">
              NGO share (%)
            </label>
            <input
              id="ngo_pct"
              type="number"
              min={NGO_PCT_MIN}
              max={NGO_PCT_MAX_AT_DEFAULT_PLATFORM}
              value={ngoPct}
              onChange={(e) =>
                setNgoPct(Math.max(NGO_PCT_MIN, parseInt(e.target.value, 10) || NGO_PCT_MIN))
              }
              className="w-20 rounded-md border border-gray-200 px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <div className="flex items-center gap-2 text-gray-500">
            <span className="w-28">SevaPremi share</span>
            <span className="font-medium text-gray-700">{PLATFORM_PCT_DEFAULT}%</span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-gray-500">
            <span className="w-28">Designer (you)</span>
            <span className={`font-medium ${designerPct < 40 ? 'text-red-600' : 'text-green-700'}`}>
              {designerPct}%
            </span>
            {designerPct < 40 && <span className="text-red-600">— must be ≥ 40%</span>}
          </div>
        </div>
      )}

      {/* Promo opt-in */}
      {mode !== 'free' && (
        <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={promoOptIn}
            onChange={(e) => setPromoOptIn(e.target.checked)}
            className="accent-indigo-900"
          />
          <span>
            Allow promo discounts{' '}
            <span className="text-xs text-gray-500">(deducted from your share only)</span>
          </span>
        </label>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSubmit(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
        >
          {isPending && saveAsDraft && (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          )}
          Save draft
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleSubmit(false)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 disabled:opacity-50"
        >
          {isPending && !saveAsDraft && (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          )}
          Publish listing
        </button>

        {listing?.status === 'active' && (
          <span className="text-xs text-green-700">
            ✓ Listing is live (
            {listing.pricing_mode === 'free' ? 'free access' : listing.pricing_mode})
          </span>
        )}
        {listing?.status === 'draft' && (
          <span className="text-xs text-amber-700">Draft — not yet visible to buyers</span>
        )}
      </div>

      {saved && !error && (
        <p className="mt-3 text-sm text-green-700">Listing saved successfully.</p>
      )}
      {error && (
        <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
