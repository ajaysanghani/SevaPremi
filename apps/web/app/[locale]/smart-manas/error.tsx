'use client';

import { PairedPageError } from '@/components/decks/paired-page-error';

export default function SmartManasError({ reset }: { error: Error; reset: () => void }) {
  return (
    <PairedPageError
      lang="gu"
      message="આ પાનું લોડ થઈ શક્યું નહીં."
      retryLabel="ફરી પ્રયત્ન કરો"
      homeLabel="હોમ પર જાઓ"
      reset={reset}
    />
  );
}
