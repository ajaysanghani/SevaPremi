'use client';

import { PairedPageError } from '@/components/decks/paired-page-error';

export default function SmartManoosError({ reset }: { error: Error; reset: () => void }) {
  return (
    <PairedPageError
      lang="mr"
      message="हे पान लोड होऊ शकलं नाही."
      retryLabel="पुन्हा प्रयत्न करा"
      homeLabel="होमवर जा"
      reset={reset}
    />
  );
}
