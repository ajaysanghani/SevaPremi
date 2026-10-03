'use client';

import dynamic from 'next/dynamic';
import { useRouter } from '@/i18n/routing';
import { StepWizard, type WizardStep } from '@/components/entity';
import { saveBuilderProfile } from '../actions';
import type { WizardData } from './_wizard-shared';

// Re-exported for edit/page.tsx consumers — source of truth is _wizard-shared.tsx.
export type { ProfilePlaceRow, CategoryOption, TagFollow, LocalityFollow } from './_wizard-shared';

// ---------------------------------------------------------------------------
// Public prop types
// ---------------------------------------------------------------------------

export type ProfileBuilderWizardProps = {
  locale: string;
  username: string;
  initialAvatarUrl: string | null;
  initialBio: string | null;
  initialTagline: string | null;
  initialPrimaryLocalityId: string | null;
  initialPrimaryLocalityName: string | null;
  initialPlaces: import('./_wizard-shared').ProfilePlaceRow[];
  categories: import('./_wizard-shared').CategoryOption[];
  initialCategoryIds: string[];
  initialTagFollows: import('./_wizard-shared').TagFollow[];
  initialLocalityFollows: import('./_wizard-shared').LocalityFollow[];
  targetProfileId?: string;
};

// ---------------------------------------------------------------------------
// Lazy step components
// ---------------------------------------------------------------------------

function StepSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="bg-surface-sunken h-4 w-3/4 rounded-full" />
      <div className="bg-surface-sunken h-4 w-1/2 rounded-full" />
      <div className="bg-surface-sunken h-24 w-full rounded-xl" />
    </div>
  );
}

const YouStepLazy = dynamic(
  () => import('./YouStepContent').then((m) => ({ default: m.YouStepContent })),
  { ssr: false, loading: () => <StepSkeleton /> },
);

const WhereStepLazy = dynamic(
  () => import('./WhereStepContent').then((m) => ({ default: m.WhereStepContent })),
  { ssr: false, loading: () => <StepSkeleton /> },
);

const InterestsStepLazy = dynamic(
  () => import('./InterestsStepContent').then((m) => ({ default: m.InterestsStepContent })),
  { ssr: false, loading: () => <StepSkeleton /> },
);

// ---------------------------------------------------------------------------
// ProfileBuilderWizard — thin orchestrator
// ---------------------------------------------------------------------------

export function ProfileBuilderWizard({
  locale,
  username,
  initialAvatarUrl,
  initialBio,
  initialTagline,
  initialPrimaryLocalityId,
  initialPrimaryLocalityName,
  initialPlaces,
  categories,
  initialCategoryIds,
  initialTagFollows,
  initialLocalityFollows,
  targetProfileId,
}: ProfileBuilderWizardProps) {
  const router = useRouter();

  const initialData: WizardData = {
    tagline: initialTagline ?? '',
    bio: initialBio ?? '',
    primaryLocalityId: initialPrimaryLocalityId,
    primaryLocalityName: initialPrimaryLocalityName,
  };

  const steps: ReadonlyArray<WizardStep<WizardData>> = [
    {
      id: 'you',
      title: 'About you',
      render: ({ data, patch }) => (
        <YouStepLazy
          data={data}
          patch={patch}
          initialAvatarUrl={initialAvatarUrl}
          username={username}
          targetProfileId={targetProfileId}
        />
      ),
    },
    {
      id: 'where',
      title: 'Where you are',
      optional: true,
      render: ({ data, patch }) => (
        <WhereStepLazy
          data={data}
          patch={patch}
          initialPlaces={initialPlaces}
          targetProfileId={targetProfileId}
        />
      ),
    },
    {
      id: 'interests',
      title: 'Problems you want gone',
      optional: true,
      render: ({ data }) => (
        <InterestsStepLazy
          categories={categories}
          initialCategoryIds={initialCategoryIds}
          initialTagFollows={initialTagFollows}
          initialLocalityFollows={initialLocalityFollows}
          primaryLocalityName={data.primaryLocalityName}
        />
      ),
    },
  ];

  async function handleComplete(data: WizardData) {
    const result = await saveBuilderProfile(
      locale,
      {
        bio: data.bio || null,
        tagline: data.tagline || null,
        primaryLocalityId: data.primaryLocalityId || null,
      },
      targetProfileId,
    );
    if (result.ok) {
      router.push(`/u/${username}` as never);
    }
    return result;
  }

  return (
    <div className="bg-surface min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-xl">
        <h1 className="text-ink mb-6 text-xl font-bold">Build your profile</h1>
        {/* No persistKey: this wizard edits live server data; a localStorage draft
            would silently overwrite newer edits from inline editors or other sessions. */}
        <StepWizard
          steps={steps}
          initialData={initialData}
          onComplete={handleComplete}
          submitLabel="Save profile"
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Legacy aliases kept for existing imports.
// ---------------------------------------------------------------------------
export { ProfileBuilderWizard as PersonaBuilderWizard };
export type { ProfileBuilderWizardProps as PersonaBuilderWizardProps };
