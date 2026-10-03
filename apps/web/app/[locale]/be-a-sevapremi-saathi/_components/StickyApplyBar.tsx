'use client';

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useTrack } from '@sevapremi/analytics';

export function StickyApplyBar({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);
  const track = useTrack();

  useEffect(() => {
    function onScroll() {
      // Show after 600 px scroll on mobile.
      setVisible(window.scrollY > 600);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Apply"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white p-3 shadow-lg md:hidden"
    >
      <a
        href="#express-interest"
        onClick={() =>
          track({
            event: 'saathi_express_interest_clicked',
            locale: typeof document !== 'undefined' ? document.documentElement.lang : 'en',
            entity_type: 'saathi_landing',
            entity_id: 'be-a-sevapremi-saathi',
            stage: 'recruitment',
            viewer_personas: [],
            cta_position: 'sticky',
          })
        }
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-indigo-900 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400"
      >
        {label}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}
