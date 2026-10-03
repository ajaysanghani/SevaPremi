'use client';

import { Phone } from 'lucide-react';
import { useTrack } from '@sevapremi/analytics';

type Props = {
  phone: string;
  name: string;
  slug: string;
  entityId: string;
  locale: string;
};

export function HelplineButton({ phone, name, slug, entityId, locale }: Props) {
  const track = useTrack();
  return (
    <a
      href={`tel:${phone}`}
      onClick={() =>
        track({
          event: 'crisis_helpline_clicked',
          locale,
          entity_type: 'crisis_event',
          entity_id: entityId,
          stage: 'crisis',
          viewer_personas: [],
          crisis_slug: slug,
          helpline_name: name,
        })
      }
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400"
      aria-label={`Call ${name}: ${phone}`}
    >
      <Phone className="h-4 w-4" aria-hidden="true" />
      {phone}
    </a>
  );
}
