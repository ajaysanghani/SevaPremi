'use client';

import { useState, useTransition } from 'react';
import { Bookmark } from 'lucide-react';
import { ShareBar } from '@sevapremi/ui';
import { useTrack } from '@sevapremi/analytics';
import { toggleProfileSave } from '../actions';

type Props = {
  profileId: string;
  initialSaved: boolean;
  shareUrl: string;
  shareTitle: string;
};

// Profile uses the same standard <ShareBar> (WhatsApp · native · copy) as
// the hubs, with analytics, instead of a one-off share button. Save stays local.
export function SaveShareButtons({ profileId, initialSaved, shareUrl, shareTitle }: Props) {
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();
  const track = useTrack();

  function handleSave() {
    startTransition(async () => {
      const res = await toggleProfileSave(profileId);
      if (res.ok && typeof res.saved === 'boolean') setSaved(res.saved);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleSave}
        disabled={isPending}
        aria-pressed={saved}
        className="border-border text-ink hover:bg-surface-sunken focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 disabled:pointer-events-none disabled:opacity-60"
      >
        <Bookmark size={15} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
        {saved ? 'Saved' : 'Save'}
      </button>
      <ShareBar
        url={shareUrl}
        title={shareTitle}
        onShare={(channel) =>
          track({
            event: 'content_shared',
            entity_type: 'profile',
            entity_id: profileId,
            stage: channel,
            locale: 'en',
            viewer_personas: [],
          })
        }
      />
    </div>
  );
}
