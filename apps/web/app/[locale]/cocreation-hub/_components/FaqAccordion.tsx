'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTrack } from '@sevapremi/analytics';

type FaqItem = { id: string; question: string; answer: string };

export function FaqAccordion({ items, locale }: { items: FaqItem[]; locale: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const track = useTrack();

  function toggle(id: string) {
    const next = open === id ? null : id;
    setOpen(next);
    if (next) {
      track({
        event: 'cocreation_faq_opened',
        locale,
        entity_type: 'cocreation_faq',
        entity_id: id,
        stage: 'recruitment',
        viewer_personas: [],
      });
    }
  }

  return (
    <div className="border-sevapremi-indigoDeep/10 divide-sevapremi-indigoDeep/10 divide-y rounded-2xl border bg-white/70">
      {items.map((item) => {
        const isOpen = open === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              id={`faq-btn-${item.id}`}
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              aria-controls={`faq-${item.id}`}
              className="text-sevapremi-indigoDeep hover:bg-sevapremi-indigoDeep/5 flex min-h-[44px] w-full items-center justify-between gap-4 px-4 py-4 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 sm:px-6 sm:py-5 sm:text-base"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={`text-sevapremi-indigoDeep/50 h-5 w-5 flex-shrink-0 transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div
                id={`faq-${item.id}`}
                role="region"
                aria-labelledby={`faq-btn-${item.id}`}
                className="text-sevapremi-indigoDeep/80 px-4 pb-5 text-sm leading-relaxed sm:px-6"
              >
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
