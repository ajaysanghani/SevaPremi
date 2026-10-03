'use client';

import { useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import type { PersonaKey } from '@sevapremi/validators';
import { saveWelcomeProfile } from './actions';
import { TOTAL_STEPS, STEP_WIDTH } from './_welcome-constants';
import type { CategoryOption, LocalityOption, TagOption } from './_welcome-constants';

// ---------------------------------------------------------------------------
// Lazy step components
// ---------------------------------------------------------------------------

function WelcomeStepSkeleton() {
  return (
    <div className="w-full max-w-2xl animate-pulse space-y-4">
      <div className="h-8 w-3/4 rounded-full bg-neutral-200" />
      <div className="h-4 w-1/2 rounded-full bg-neutral-200" />
      <div className="h-48 w-full rounded-2xl bg-neutral-200" />
    </div>
  );
}

const IntentLazy = dynamic(
  () => import('./WelcomeStepIntent').then((m) => ({ default: m.WelcomeStepIntent })),
  { ssr: false, loading: () => <WelcomeStepSkeleton /> },
);

const Step1Lazy = dynamic(
  () => import('./WelcomeStep1').then((m) => ({ default: m.WelcomeStep1 })),
  { ssr: false, loading: () => <WelcomeStepSkeleton /> },
);

const Step2Lazy = dynamic(
  () => import('./WelcomeStep2').then((m) => ({ default: m.WelcomeStep2 })),
  { ssr: false, loading: () => <WelcomeStepSkeleton /> },
);

const Step3Lazy = dynamic(
  () => import('./WelcomeStep3').then((m) => ({ default: m.WelcomeStep3 })),
  { ssr: false, loading: () => <WelcomeStepSkeleton /> },
);

const Step4Lazy = dynamic(
  () => import('./WelcomeStep4').then((m) => ({ default: m.WelcomeStep4 })),
  { ssr: false, loading: () => <WelcomeStepSkeleton /> },
);

// ---------------------------------------------------------------------------
// WelcomeWizard — thin orchestrator
//   step 1 intent · 2 interests · 3 tour · 4 locality · 5 review
// ---------------------------------------------------------------------------

export function WelcomeWizard({
  pilotLocalities,
  categories,
}: {
  pilotLocalities: LocalityOption[];
  categories: CategoryOption[];
}) {
  const t = useTranslations('welcome');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [step, setStep] = useState(1);
  const [tourSeen, setTourSeen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedPersonas, setSelectedPersonas] = useState<PersonaKey[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<TagOption[]>([]);
  const [selectedLocality, setSelectedLocality] = useState<{ id: string; label: string } | null>(
    null,
  );

  function togglePersona(persona: PersonaKey) {
    setSelectedPersonas((prev) =>
      prev.includes(persona) ? prev.filter((p) => p !== persona) : [...prev, persona],
    );
  }

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function addTag(tag: TagOption) {
    setSelectedTags((prev) => (prev.some((t) => t.id === tag.id) ? prev : [...prev, tag]));
  }

  function removeTag(id: string) {
    setSelectedTags((prev) => prev.filter((t) => t.id !== id));
  }

  function handleTourComplete() {
    setTourSeen(true);
    setStep(4);
  }

  function handleSave() {
    setError(null);
    // Everyone keeps the `sevapremi` base; chosen intents add personas.
    const personas = Array.from(new Set<PersonaKey>([...selectedPersonas, 'sevapremi']));
    const defaultPersona: PersonaKey = selectedPersonas[0] ?? 'sevapremi';
    startTransition(async () => {
      const result = await saveWelcomeProfile({
        primaryLocalityId: selectedLocality?.id ?? null,
        categoryIds: selectedCategoryIds,
        tagIds: selectedTags.map((t) => t.id),
        tourCompletedAt: tourSeen ? new Date().toISOString() : null,
        personas,
        defaultPersona,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push('/');
    });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-start bg-neutral-50 px-4 py-12">
      {/* Progress bar */}
      <div className="mb-8 w-full max-w-2xl">
        <p className="mb-2 text-right text-xs text-neutral-500">
          {t('stepOf', { current: step, total: TOTAL_STEPS })}
        </p>
        <div className="h-1 overflow-hidden rounded-full bg-neutral-200">
          <div
            className={`bg-brand-600 h-full rounded-full transition-all duration-300 ${STEP_WIDTH[step] ?? 'w-0'}`}
          />
        </div>
      </div>

      {step === 1 && (
        <IntentLazy
          selectedPersonas={selectedPersonas}
          onToggle={togglePersona}
          onClear={() => setSelectedPersonas([])}
          onNext={() => setStep(2)}
        />
      )}

      {step === 2 && (
        <Step1Lazy
          categories={categories}
          selectedCategoryIds={selectedCategoryIds}
          onToggleCategory={toggleCategory}
          selectedTags={selectedTags}
          onAddTag={addTag}
          onRemoveTag={removeTag}
          onNext={() => setStep(3)}
        />
      )}

      {step === 3 && <Step2Lazy onComplete={handleTourComplete} onSkip={() => setStep(4)} />}

      {step === 4 && (
        <Step3Lazy
          pilotLocalities={pilotLocalities}
          selectedLocality={selectedLocality}
          onSelectLocality={setSelectedLocality}
          onNext={() => setStep(5)}
          onBack={() => setStep(3)}
          onSkip={() => setStep(5)}
        />
      )}

      {step === 5 && <Step4Lazy isPending={isPending} error={error} onSave={handleSave} />}
    </div>
  );
}
