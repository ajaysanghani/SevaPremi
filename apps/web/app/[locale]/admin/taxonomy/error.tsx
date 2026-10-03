'use client';

export default function TaxonomyQueueError({ error }: { error: Error }) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-sm text-red-600">Could not load taxonomy queue: {error.message}</p>
    </div>
  );
}
