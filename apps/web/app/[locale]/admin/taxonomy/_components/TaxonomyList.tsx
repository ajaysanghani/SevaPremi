'use client';

import { useState } from 'react';
import { TaxonomyEntryRow, type TaxonomyEntry } from './TaxonomyEntryRow';

export function TaxonomyList({ initialEntries }: { initialEntries: TaxonomyEntry[] }) {
  const [entries, setEntries] = useState(initialEntries);

  if (entries.length === 0) {
    return (
      <div className="flex min-h-[20vh] flex-col items-center justify-center px-4 py-12 text-center">
        <p className="text-sm text-[rgb(var(--muted-foreground))]">
          No member-added entries in the last 30 days.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[rgb(var(--border))] px-4" role="list">
      {entries.map((entry) => (
        <TaxonomyEntryRow
          key={entry.id}
          entry={entry}
          onDeleted={(id) => setEntries((prev) => prev.filter((e) => e.id !== id))}
        />
      ))}
    </ul>
  );
}
