'use client';

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@sevapremi/ui';
import { useTrack } from '@sevapremi/analytics';

/**
 * Mobile-only sticky action bar. Appears after the hero scrolls away and
 * smooth-scrolls to the on-page Express Interest section. Hidden on md+.
 */
export function StickyApplyBar({ label, locale }: { label: string; locale: string }) {
  const [visible, setVisible] = useState(false);
  const track = useTrack();

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > 600);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    track({
      event: 'sevamentor_cta_clicked',
      locale,
      entity_type: 'sevamentor_landing',
      entity_id: 'be-a-seva-mentor',
      stage: 'recruitment',
      viewer_personas: [],
      cta_id: 'apply',
      cta_position: 'sticky',
    });
    // Prefer the on-screen element: streaming-SSR can leave a hidden
    // duplicate-id template that getElementById would resolve first.
    const matches = document.querySelectorAll('[id="express-interest"]');
    let target: HTMLElement | null = null;
    matches.forEach((el) => {
      if (!target && (el as HTMLElement).offsetParent !== null) target = el as HTMLElement;
    });
    if (!target) target = document.getElementById('express-interest');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <div
      role="region"
      aria-label="Become a SevaMentor"
      className="bg-sevapremi-khadi/95 border-sevapremi-indigoDeep/10 fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3 backdrop-blur md:hidden"
    >
      <a
        href="#express-interest"
        onClick={onClick}
        className={buttonVariants({ variant: 'solid', tone: 'terracotta', size: 'lg' }) + ' w-full'}
      >
        {label}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}
