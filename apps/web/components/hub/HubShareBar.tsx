'use client';

import { useTrack } from '@sevapremi/analytics';
import { ShareBar } from '@sevapremi/ui';

type Props = {
  url: string;
  title: string;
  entityType: string;
  entitySlug: string;
  className?: string;
};

export function HubShareBar({ url, title, entityType, entitySlug, className }: Props) {
  const track = useTrack();

  return (
    <ShareBar
      url={url}
      title={title}
      className={className}
      onShare={(channel) =>
        track({
          event: 'content_shared',
          entity_type: entityType,
          entity_id: entitySlug,
          stage: channel,
          locale: 'en',
          viewer_personas: [],
        })
      }
    />
  );
}
