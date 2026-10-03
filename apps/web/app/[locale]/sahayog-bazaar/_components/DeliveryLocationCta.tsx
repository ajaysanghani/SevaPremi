'use client';

import { useEffect, useState } from 'react';
import { MapPinned, Pencil } from 'lucide-react';
import { Button, buttonVariants } from '@sevapremi/ui';
import { LocationCapture, type PickedLocation } from '@/components/location-capture';

// The catalogue's single solid `primary` (design-language P2). Replaces the
// away-pointing "Sell on Sahayog Bazaar" primary (reject-list #10). Captures a
// delivery hint client-side (localStorage) — used later to pre-fill checkout
// and, once serviceability lands, to upgrade ETA copy. The MapLibre map only
// mounts when the panel is open, so it never costs the catalogue its LCP.
const KEY = 'sevashop:delivery';
type Saved = { lat: number; lng: number; label: string; breadcrumb: string | null };

export function DeliveryLocationCta() {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setSaved(JSON.parse(raw) as Saved);
    } catch {
      // ignore unreadable/legacy values
    }
  }, []);

  function handlePick(p: PickedLocation) {
    const next: Saved = {
      lat: p.lat,
      lng: p.lng,
      label: p.geocode?.label ?? 'Selected location',
      breadcrumb: p.geocode?.breadcrumb ?? null,
    };
    setSaved(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage may be unavailable (private mode) — keep the in-memory hint
    }
    setOpen(false);
  }

  if (open) {
    return (
      <div className="bg-surface-raised border-border w-full max-w-md rounded-2xl border p-4 text-left">
        <p className="text-ink mb-3 text-sm font-semibold">Where should we deliver?</p>
        <LocationCapture
          marker={saved ? { lat: saved.lat, lng: saved.lng } : null}
          onPick={handlePick}
          label={saved?.label ?? null}
          breadcrumb={saved?.breadcrumb ?? null}
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className={`${buttonVariants({ variant: 'ghost', tone: 'primary', size: 'sm' })} mt-2`}
        >
          Done
        </button>
      </div>
    );
  }

  if (saved) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonVariants({ variant: 'outline', tone: 'primary', size: 'md' })}
      >
        <MapPinned size={16} aria-hidden="true" />
        Deliver to {saved.label}
        <Pencil size={14} aria-hidden="true" />
      </button>
    );
  }

  return (
    <Button onClick={() => setOpen(true)}>
      <MapPinned size={16} aria-hidden="true" />
      Set delivery location
    </Button>
  );
}
