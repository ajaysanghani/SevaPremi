'use client';

import type { ReactNode } from 'react';
import { useTrack } from '@sevapremi/analytics';
import { Link } from '@/i18n/routing';

type Props = {
  href: string;
  slug: string;
  locale: string;
  source?: 'db' | 'catalogue';
  className?: string;
  children: ReactNode;
};

export function ProblemCardLink({ href, slug, locale, source = 'db', className, children }: Props) {
  const track = useTrack();

  return (
    <Link
      href={href}
      className={className}
      onMouseDown={() =>
        track({
          event: source === 'catalogue' ? 'problem_catalogue_card_opened' : 'problem_card_opened',
          locale,
          entity_type: source === 'catalogue' ? 'problem_catalogue_entry' : 'problem',
          entity_id: slug,
          stage: 'problem',
          viewer_personas: [],
        })
      }
    >
      {children}
    </Link>
  );
}
