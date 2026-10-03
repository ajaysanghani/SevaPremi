'use client';

import Link from 'next/link';

export default function AdminSaathiApplicationDetailError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-gray-600">This application could not be loaded.</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
        >
          Try again
        </button>
        <Link
          href="/admin/saathi/applications"
          className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Back to queue
        </Link>
      </div>
    </div>
  );
}
