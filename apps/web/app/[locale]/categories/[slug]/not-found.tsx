import { Link } from '@/i18n/routing';

export default function CategoryNotFound() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-24 text-center sm:px-6 lg:px-8">
      <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">
        Category not found
      </p>
      <h1 className="mb-4 text-3xl font-bold text-[rgb(var(--foreground))]">
        This category doesn't exist yet
      </h1>
      <p className="mb-8 text-sm text-[rgb(var(--muted-foreground))]">
        The category you're looking for isn't in our catalog. Browse all categories or report a
        problem directly.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/problem-categories"
          className="inline-flex min-h-[44px] items-center rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          Browse all categories
        </Link>
        <Link
          href="/problems/new"
          className="inline-flex min-h-[44px] items-center rounded-full border border-emerald-600 px-5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          Report a problem
        </Link>
      </div>
    </div>
  );
}
