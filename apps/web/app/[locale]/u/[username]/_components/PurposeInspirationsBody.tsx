// Shared read-view for the "People who inspire me" section — used by the
// server page (visitor lens) and inside the client editor card (owner lens),
// so both lenses render the identical body. Mirrors PurposeSectionBody but for
// the inspirations.people repeatable {name, category, note} shape.

export type InspirationPerson = { name: string; category?: string; note?: string };

export function PurposeInspirationsBody({ people }: { people: InspirationPerson[] }) {
  if (people.length === 0) return null;

  return (
    <ul className="space-y-3">
      {people.map((person, i) => (
        <li
          key={`${person.name}-${i}`}
          className="bg-surface-raised rounded-xl px-4 py-3 ring-1 ring-black/5"
        >
          <p className="text-ink text-sm font-semibold">
            {person.name}
            {person.category && (
              <span className="text-ink-muted ml-2 text-xs font-normal">{person.category}</span>
            )}
          </p>
          {person.note && (
            <p className="text-ink-muted mt-1 text-sm leading-relaxed">{person.note}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
