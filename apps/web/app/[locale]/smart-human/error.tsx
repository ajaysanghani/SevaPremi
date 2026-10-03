'use client';

import { PairedPageError } from '@/components/decks/paired-page-error';

export default function SmartHumanError({ reset }: { error: Error; reset: () => void }) {
  return (
    <PairedPageError
      lang="en"
      message="This page could not be loaded."
      retryLabel="Try again"
      homeLabel="Back to home"
      reset={reset}
    />
  );
}
