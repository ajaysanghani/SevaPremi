'use client';

import { SegmentError } from '../../_components/SectionFallbacks';

export default function Error(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <SegmentError {...props} />;
}
