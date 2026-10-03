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
        event: 'saathi_faq_opened',
        locale,
        entity_type: 'saathi_faq',
        entity_id: id,
        stage: 'recruitment',
        viewer_personas: [],
      });
    }
  }

  return (
    <div className="divide-y divide-gray-100 rounded-lg border border-gray-100 bg-white">
      {items.map((item) => {
        const isOpen = open === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              aria-controls={`faq-${item.id}`}
              className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left text-sm font-medium text-gray-900 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 sm:px-6 sm:py-5"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={`h-5 w-5 flex-shrink-0 text-gray-400 transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div
                id={`faq-${item.id}`}
                role="region"
                className="px-4 pb-5 text-sm leading-relaxed text-gray-700 sm:px-6"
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
