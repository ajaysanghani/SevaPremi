'use client';

import { PairedPageError } from '@/components/decks/paired-page-error';

export default function SmartManavError({ reset }: { error: Error; reset: () => void }) {
  return (
    <PairedPageError
      lang="hi"
      message="यह पेज लोड नहीं हो सका।"
      retryLabel="फिर से कोशिश करें"
      homeLabel="होम पर जाएँ"
      reset={reset}
    />
  );
}
