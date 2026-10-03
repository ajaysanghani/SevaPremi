import { getTranslations } from 'next-intl/server';
import { Stepper, SectionHeader, type StepperStep } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';

// §6.4-3: the problem's place in the north-star flow, from entity status +
// joins that already exist (ideas, inspired solutions, circle links, story
// sidecars) — no new schema. The current step coaches the gap (§8.2).
export type NorthStarProgress = {
  verified: boolean;
  ideaCount: number;
  hasBlueprint: boolean;
  hasCircle: boolean;
  hasStory: boolean;
};

const COACH_CTA_CLASS = 'font-semibold text-brand-700 hover:underline';

export async function NorthStarStepper({
  progress,
  locale,
}: {
  progress: NorthStarProgress;
  locale: string;
}) {
  const t = await getTranslations({ locale, namespace: 'problemDetail.progress' });

  const ideasLabel =
    progress.ideaCount > 0
      ? `${t('stepIdeas')} (${progress.ideaCount.toLocaleString('en-IN')})`
      : t('stepIdeas');

  const done = [
    true,
    progress.verified,
    progress.ideaCount > 0,
    progress.hasBlueprint,
    progress.hasCircle,
    progress.hasStory,
  ];
  const currentIdx = done.findIndex((d) => !d);

  const labels = [
    t('stepReported'),
    t('stepVerified'),
    ideasLabel,
    t('stepBlueprint'),
    t('stepCircle'),
    t('stepStory'),
  ];

  const steps: StepperStep[] = labels.map((label, i) => ({
    label,
    state: done[i] ? 'done' : i === currentIdx ? 'current' : 'todo',
  }));

  const coach =
    currentIdx === 1 ? (
      <p>
        {t('coachVerified')}{' '}
        <a href="#idea-form" className={COACH_CTA_CLASS}>
          {t('coachVerifiedCta')}
        </a>
      </p>
    ) : currentIdx === 2 ? (
      <p>
        {t('coachIdeas')}{' '}
        <a href="#idea-form" className={COACH_CTA_CLASS}>
          {t('coachIdeasCta')}
        </a>
      </p>
    ) : currentIdx === 3 ? (
      <p>
        {t('coachBlueprint')}{' '}
        <Link href="/solution-blueprints" className={COACH_CTA_CLASS}>
          {t('coachBlueprintCta')}
        </Link>
      </p>
    ) : currentIdx === 4 ? (
      <p>
        {t('coachCircle')}{' '}
        <Link href="/action-circles/new" className={COACH_CTA_CLASS}>
          {t('coachCircleCta')}
        </Link>
      </p>
    ) : currentIdx === 5 ? (
      <p>{t('coachStory')}</p>
    ) : null;

  return (
    <section aria-label={t('title')} className="mt-10">
      <SectionHeader title={t('title')} />
      <Stepper steps={steps}>{coach}</Stepper>
    </section>
  );
}
