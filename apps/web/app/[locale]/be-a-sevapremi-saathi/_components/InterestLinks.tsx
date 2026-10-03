'use client';

import { Mail, MessageCircle } from 'lucide-react';
import { useTrack } from '@sevapremi/analytics';

const BTN =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md px-6 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300';

/** Express-interest CTAs: WhatsApp and email only — nothing is collected on this site. */
export function InterestLinks({
  locale,
  whatsappHref,
  mailtoHref,
}: {
  locale: string;
  whatsappHref: string;
  mailtoHref: string;
}) {
  const track = useTrack();
  const fire = (cta_position: string) =>
    track({
      event: 'saathi_express_interest_clicked',
      locale,
      entity_type: 'saathi_landing',
      entity_id: 'be-a-sevapremi-saathi',
      stage: 'recruitment',
      viewer_personas: [],
      cta_position,
    });
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => fire('form')}
        className={`${BTN} bg-white text-indigo-900 hover:bg-indigo-50`}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        Message us on WhatsApp
      </a>
      <a
        href={mailtoHref}
        onClick={() => fire('form')}
        className={`${BTN} border border-white/40 text-white hover:bg-white/10`}
      >
        <Mail className="h-4 w-4" aria-hidden="true" />
        Email us
      </a>
    </div>
  );
}
