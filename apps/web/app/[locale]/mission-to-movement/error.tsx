'use client';

import { Button, buttonVariants } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';

export default function MissionToMovementError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-4 text-center">
      <p className="text-ink text-lg">This page did not load.</p>
      <div className="flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className={buttonVariants({ variant: 'outline', tone: 'indigo' })}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
