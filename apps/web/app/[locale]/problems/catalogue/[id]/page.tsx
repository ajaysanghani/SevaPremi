import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { getEntryById } from '@/lib/problems/common-catalogue';
import type { PersonaKey } from '@sevapremi/validators';

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'connector'];

export const revalidate = 86400;

const CATEGORY_LABELS: Record<string, string> = {
  waste: 'Waste',
  water: 'Water',
  sanitation: 'Sanitation',
  health: 'Health',
  education: 'Education',
  public_safety: 'Public Safety',
  transport: 'Transport',
  energy: 'Energy',
  housing: 'Housing',
  livelihood: 'Livelihood',
  environment: 'Environment',
  women_safety: 'Women Safety',
  child_welfare: 'Child Welfare',
  governance: 'Governance',
  other: 'Other',
};

const CATEGORY_COLORS: Record<string, string> = {
  waste: 'bg-amber-100 text-amber-800',
  water: 'bg-blue-100 text-blue-800',
  sanitation: 'bg-teal-100 text-teal-800',
  health: 'bg-red-100 text-red-800',
  education: 'bg-purple-100 text-purple-800',
  public_safety: 'bg-orange-100 text-orange-800',
  transport: 'bg-slate-100 text-slate-800',
  energy: 'bg-yellow-100 text-yellow-800',
  housing: 'bg-lime-100 text-lime-800',
  livelihood: 'bg-emerald-100 text-emerald-800',
  environment: 'bg-green-100 text-green-800',
  women_safety: 'bg-pink-100 text-pink-800',
  child_welfare: 'bg-violet-100 text-violet-800',
  governance: 'bg-indigo-100 text-indigo-800',
  other: 'bg-gray-100 text-gray-800',
};

const SEVERITY_LABELS: Record<number, string> = {
  1: 'Low',
  2: 'Moderate',
  3: 'Medium',
  4: 'High',
  5: 'Critical',
};

const SEVERITY_COLORS: Record<number, string> = {
  1: 'bg-green-100 text-green-800',
  2: 'bg-yellow-100 text-yellow-800',
  3: 'bg-orange-100 text-orange-800',
  4: 'bg-red-100 text-red-800',
  5: 'bg-red-200 text-red-900',
};

type PageParams = { locale: string; id: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { id } = await params;
  const entry = getEntryById(id);
  if (!entry) return { title: 'Problem Template Not Found' };

  const title = entry.title_i18n.en;
  const category = CATEGORY_LABELS[entry.category] ?? entry.category;
  return {
    title: `${title} · ${category} · SevaPremi`,
    description: `A common ${category.toLowerCase()} problem template you can report in your locality on SevaPremi.`,
  };
}

export default async function CatalogueEntryPage({ params }: { params: Promise<PageParams> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const entry = getEntryById(id);
  if (!entry) notFound();

  const localeKey = (locale.split('-')[0] ?? 'en') as 'en' | 'ta';
  const title = entry.title_i18n[localeKey] ?? entry.title_i18n.en;
  const summary = entry.summary_i18n?.[localeKey] ?? entry.summary_i18n?.en ?? '';
  const categoryLabel = CATEGORY_LABELS[entry.category] ?? entry.category;
  const categoryColor = CATEGORY_COLORS[entry.category] ?? 'bg-gray-100 text-gray-800';
  const severity = entry.severity_hint ?? 3;
  const severityLabel = SEVERITY_LABELS[severity] ?? String(severity);
  const severityColor = SEVERITY_COLORS[severity] ?? 'bg-gray-100 text-gray-800';

  const reportHref = `/problems/new?fromTemplate=${encodeURIComponent(entry.id)}` as never;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        href="/problems"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
      >
        ← Back to Problems
      </Link>

      <header className="mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${categoryColor}`}>
            {categoryLabel}
          </span>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${severityColor}`}>
            {severityLabel} severity
          </span>
          <span className="rounded-full bg-[rgb(var(--muted))] px-3 py-1 text-xs font-medium text-[rgb(var(--muted-foreground))]">
            {entry.layer.replace(/_/g, ' ')}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[rgb(var(--foreground))] sm:text-3xl">
          {title}
        </h1>
        {summary && (
          <p className="mt-3 text-base leading-relaxed text-[rgb(var(--muted-foreground))]">
            {summary}
          </p>
        )}
      </header>

      {entry.default_tags && entry.default_tags.length > 0 && (
        <section className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
            Common tags
          </p>
          <div className="flex flex-wrap gap-2">
            {entry.default_tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[rgb(var(--border))] px-3 py-1 text-xs text-[rgb(var(--foreground))]"
              >
                #{tag}
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="rounded-2xl border border-dashed border-[rgb(var(--border))] bg-[rgb(var(--muted))]/20 p-6">
        <p className="text-sm font-medium text-[rgb(var(--foreground))]">
          Is this problem affecting your locality?
        </p>
        <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
          Report it and connect with neighbours, experts, and change leaders to solve it together.
        </p>
        <Link
          href={reportHref}
          className="bg-brand-700 hover:bg-brand-800 mt-4 inline-flex min-h-[44px] items-center rounded-full px-5 py-2.5 text-sm font-semibold text-white"
        >
          Report this problem in my locality →
        </Link>
      </div>
    </div>
  );
}
