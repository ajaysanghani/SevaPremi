import Link from 'next/link';

// Root fallback (outside the [locale] layout) — renders its own document.
export default function NotFound() {
  return (
    <html lang="en">
      <body className="bg-[rgb(var(--background))] px-4 py-12 text-center text-[rgb(var(--foreground))] antialiased">
        <h1 className="text-3xl font-bold">Page not found</h1>
        <p className="mt-3">We could not find the page you were looking for.</p>
        <p className="mt-6">
          <Link href="/" className="text-brand-700 font-semibold underline underline-offset-4">
            Go to SevaPremi home
          </Link>
        </p>
      </body>
    </html>
  );
}
