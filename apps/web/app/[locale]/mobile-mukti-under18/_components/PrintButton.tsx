'use client';

import { Printer } from 'lucide-react';
import { buttonVariants, cn } from '@sevapremi/ui';
import { kidsZeroMobilePhone as c } from '../content';
import { useShareClicked } from './analytics';

/**
 * Prints the page as a two-page handout — the hero, the two day strips, the
 * three levels and the workshop offer, with the WhatsApp number and the page
 * URL as plain text. Everything else is `print:hidden`.
 */
export function PrintButton({ locale }: { locale: string }) {
  const shareClicked = useShareClicked(locale);

  return (
    <button
      type="button"
      onClick={() => {
        shareClicked('print');
        window.print();
      }}
      className={cn(
        buttonVariants({ variant: 'ghost', tone: 'indigo', size: 'md' }),
        'print:hidden',
      )}
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      {c.printLabel}
    </button>
  );
}
