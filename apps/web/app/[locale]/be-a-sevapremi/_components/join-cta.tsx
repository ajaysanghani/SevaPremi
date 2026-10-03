'use client';

import { useParams } from 'next/navigation';
import { Link } from '@/i18n/routing';
import { useTrack } from '@sevapremi/analytics';

type Position = 'hero' | 'final' | 'sticky' | 'observe' | 'report' | 'group';
type Variant = 'primary' | 'ghost';

export function JoinCta({
  position,
  label,
  fullWidth = false,
  variant = 'primary',
}: {
  position: Position;
  label: string;
  fullWidth?: boolean;
  variant?: Variant;
}) {
  const track = useTrack();
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale ?? 'en';

  const base =
    'focus-visible:outline-sevapremi-saffronRule inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

  const styles =
    variant === 'primary'
      ? 'bg-sevapremi-indigoDeep hover:bg-sevapremi-indigoDeep/90 px-7 text-white'
      : 'border-sevapremi-indigoDeep/25 hover:bg-sevapremi-indigoDeep/5 text-sevapremi-indigoDeep border bg-white/60';

  return (
    <Link
      href="/coming-soon/join"
      data-testid={`join-cta-${position}`}
      onClick={() => {
        track({
          event: 'landing_signup_clicked',
          locale,
          entity_type: 'landing',
          entity_id: 'be-a-sevapremi',
          stage: 'entry',
          viewer_personas: [],
          cta_position: position,
        });
      }}
      className={[base, styles, fullWidth ? 'w-full' : ''].join(' ').trim()}
    >
      <span>{label}</span>
      <span aria-hidden>→</span>
    </Link>
  );
}
