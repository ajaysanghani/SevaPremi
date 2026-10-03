'use client';

import { CategoryChips, TagSearchPicker, LocalityInterestPicker } from './_wizard-shared';
import type { CategoryOption, TagFollow, LocalityFollow } from './_wizard-shared';

export type InterestsStepContentProps = {
  categories: CategoryOption[];
  initialCategoryIds: string[];
  initialTagFollows: TagFollow[];
  initialLocalityFollows: LocalityFollow[];
  primaryLocalityName: string | null;
};

export function InterestsStepContent({
  categories,
  initialCategoryIds,
  initialTagFollows,
  initialLocalityFollows,
  primaryLocalityName,
}: InterestsStepContentProps) {
  return (
    <div className="space-y-6">
      <p className="text-ink-muted text-sm">
        Tell us the everyday problems you&apos;re most fed up with and want to see minimized.
        We&apos;ll prioritise these — where you live — and surface the missions and people working
        on them. You can change any of this later.
      </p>

      <div>
        <p className="text-ink mb-1.5 text-sm font-medium">Problems you want gone</p>
        <p className="text-ink-muted mb-3 text-sm">
          Pick the problem categories that frustrate you most.
        </p>
        <CategoryChips categories={categories} initialFollowedIds={initialCategoryIds} />
      </div>

      <div>
        <p className="text-ink mb-1.5 text-sm font-medium">Where you want them fixed</p>
        <p className="text-ink-muted mb-3 text-sm">
          Add the areas you care about, so we match you to problems near them.
        </p>
        <LocalityInterestPicker
          initialFollows={initialLocalityFollows}
          primaryLocalityName={primaryLocalityName}
        />
      </div>

      <div>
        <p className="text-ink mb-1.5 text-sm font-medium">Specific topics</p>
        <p className="text-ink-muted mb-3 text-sm">
          Optional — search for narrower issues you follow, e.g. potholes, drinking water, waste.
        </p>
        <TagSearchPicker initialFollows={initialTagFollows} />
      </div>
    </div>
  );
}
