'use client';

import { AvatarUpload } from './AvatarUpload';
import type { WizardData } from './_wizard-shared';

export type YouStepContentProps = {
  data: WizardData;
  patch: (update: Partial<WizardData>) => void;
  initialAvatarUrl: string | null;
  username: string;
  targetProfileId?: string;
};

export function YouStepContent({
  data,
  patch,
  initialAvatarUrl,
  username,
  targetProfileId,
}: YouStepContentProps) {
  return (
    <div className="space-y-5">
      <AvatarUpload
        currentUrl={initialAvatarUrl}
        displayName={username}
        targetProfileId={targetProfileId}
      />
      <p className="text-ink-muted text-sm">
        A tagline helps people understand what you care about at a glance.
      </p>
      <div>
        <label htmlFor="pb-tagline" className="text-ink block text-sm font-medium">
          Tagline
        </label>
        <input
          id="pb-tagline"
          type="text"
          value={data.tagline}
          onChange={(e) => patch({ tagline: e.target.value })}
          placeholder="e.g. Community builder from Auroville"
          maxLength={120}
          className="bg-surface border-border mt-1 w-full rounded-xl border px-4 py-2.5 text-sm"
        />
        <p className="text-ink-muted mt-1 text-right text-xs">{data.tagline.length}/120</p>
      </div>
      <details className="group">
        <summary className="text-ink-muted group-open:text-ink cursor-pointer list-none text-sm">
          + Add a longer bio (optional)
        </summary>
        <div className="mt-3">
          <textarea
            id="pb-bio"
            value={data.bio}
            onChange={(e) => patch({ bio: e.target.value })}
            placeholder="Tell us more about who you are and what drives you…"
            maxLength={500}
            rows={4}
            className="bg-surface border-border w-full rounded-xl border px-4 py-2.5 text-sm"
          />
          <p className="text-ink-muted mt-1 text-right text-xs">{data.bio.length}/500</p>
        </div>
      </details>
    </div>
  );
}
