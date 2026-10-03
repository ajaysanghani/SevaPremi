import { getTranslations } from 'next-intl/server';
import { EmptyStateCoach, SectionHeader } from '@sevapremi/ui';
import { IdeaForm } from './IdeaForm';

export type IdeaItem = {
  id: string;
  slug: string;
  summaryMd: string;
  createdAt: string;
  authorDisplay: string;
};

export async function IdeasSection({
  problemId,
  ideas,
  locale,
}: {
  problemId: string;
  ideas: IdeaItem[];
  locale: string;
}) {
  const t = await getTranslations({ locale, namespace: 'idea' });

  return (
    <section aria-label={t('tabLabel')} className="mt-10">
      <SectionHeader
        title={
          ideas.length > 0
            ? `${t('tabLabel')} (${ideas.length.toLocaleString('en-IN')})`
            : t('tabLabel')
        }
      />

      {ideas.length === 0 ? (
        <EmptyStateCoach
          message={t('emptyState')}
          ctaLabel={t('emptyCta')}
          ctaHref="#idea-form"
          ctaVariant="outline"
        />
      ) : (
        <ul className="space-y-4">
          {ideas.map((idea) => {
            const dateStr = new Date(idea.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            const paragraphs = idea.summaryMd
              .split(/\n{2,}/)
              .filter(Boolean)
              .slice(0, 3);
            return (
              <li key={idea.id} className="bg-surface-raised rounded-2xl p-4 ring-1 ring-black/5">
                <div className="text-ink space-y-2 text-sm leading-relaxed">
                  {paragraphs.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
                <p className="text-ink-muted mt-3 text-xs">
                  {idea.authorDisplay} · {dateStr}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <div id="idea-form" className="mt-8 scroll-mt-24">
        <IdeaForm parentProblemId={problemId} locale={locale} />
      </div>
    </section>
  );
}
