'use client';

import { LocalitySearch, PlacesPanel } from './_wizard-shared';
import type { WizardData, ProfilePlaceRow } from './_wizard-shared';

export type WhereStepContentProps = {
  data: WizardData;
  patch: (update: Partial<WizardData>) => void;
  initialPlaces: ProfilePlaceRow[];
  targetProfileId?: string;
};

export function WhereStepContent({
  data,
  patch,
  initialPlaces,
  targetProfileId,
}: WhereStepContentProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-ink mb-1.5 text-sm font-medium">Your primary location</p>
        <p className="text-ink-muted mb-3 text-sm">
          We show you problems and missions near here. Use your current location, or search.
        </p>
        <LocalitySearch
          value={data.primaryLocalityId ?? ''}
          name={data.primaryLocalityName}
          placeholder="Search towns, cities or districts…"
          enableGps
          onChange={(id, name) => patch({ primaryLocalityId: id, primaryLocalityName: name })}
          onClear={() => patch({ primaryLocalityId: null, primaryLocalityName: null })}
        />
      </div>

      <div>
        <p className="text-ink mb-1.5 text-sm font-medium">
          Other places you live or serve{' '}
          <span className="text-ink-muted font-normal">(optional)</span>
        </p>
        <p className="text-ink-muted mb-3 text-sm">
          Pin each place on the map or use your current location. Public places show only an
          approximate area.
        </p>
        <PlacesPanel initialPlaces={initialPlaces} targetProfileId={targetProfileId} />
      </div>
    </div>
  );
}
