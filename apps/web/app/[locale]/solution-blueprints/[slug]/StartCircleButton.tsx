'use client';

import { Target, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useTrack } from '@sevapremi/analytics';
import { buttonVariants, cn } from '@sevapremi/ui';

// "Start an Action Circle" CTA on a blueprint detail (P3.13 Slice 4). Links to the
// create flow prefilled with this blueprint as the anchor (and its mission, if any).
// Fires cta_start_circle on click, then navigates.
export function StartCircleButton({
  href,
  blueprintId,
  locale,
  className,
}: {
  href: string;
  blueprintId: string;
  locale: string;
  className?: string;
}) {
  const track = useTrack();
  return (
    <Link
      href={href as never}
      onClick={() =>
        track({
          event: 'cta_start_circle',
          locale,
          entity_type: 'solution_blueprint',
          entity_id: blueprintId,
          stage: 'solution_marketplace',
          viewer_personas: [],
        })
      }
      className={cn(buttonVariants({ variant: 'solid', tone: 'primary', size: 'md' }), className)}
    >
      <Target className="h-4 w-4" aria-hidden="true" />
      Start an Action Circle
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}
