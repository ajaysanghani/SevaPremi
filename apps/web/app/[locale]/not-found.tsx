import { buttonVariants } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';

export default function LocaleNotFound() {
  return (
    <section className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
      <h1 className="font-display text-ink text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-ink-muted mt-3">We could not find the page you were looking for.</p>
      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link href="/" className={buttonVariants({ variant: 'solid', tone: 'primary' })}>
          Go home
        </Link>
        <Link href="/smart-human" className={buttonVariants({ variant: 'outline', tone: 'primary' })}>
          Smart Human
        </Link>
      </div>
    </section>
  );
}
