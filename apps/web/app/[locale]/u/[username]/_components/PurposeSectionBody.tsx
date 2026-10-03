import { Chip } from '@sevapremi/ui';
import type { PurposeField } from './purpose-config';

// Shared read-view for a purpose section — used by the server page (visitor
// lens) and inside the client editor card (owner lens), so both lenses render
// the identical body. Empty fields are skipped; a fully empty body renders
// nothing (the callers already filter that case).

export function PurposeSectionBody({
  fields,
  data,
}: {
  fields: PurposeField[];
  data: Record<string, unknown>;
}) {
  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const value = data[field.key];

        if (field.kind === 'list') {
          const items = Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [];
          if (items.length === 0) return null;
          return (
            <div key={field.key}>
              <p className="text-ink-muted mb-1.5 text-xs font-semibold">{field.label}</p>
              <ul className="flex flex-wrap gap-1.5">
                {items.map((item, i) => (
                  <li key={`${item}-${i}`}>
                    <Chip tone="label">{item}</Chip>
                  </li>
                ))}
              </ul>
            </div>
          );
        }

        if (typeof value !== 'string' || value.trim().length === 0) return null;

        if (field.kind === 'textarea') {
          return (
            <p key={field.key} className="text-ink max-w-prose leading-relaxed">
              {value}
            </p>
          );
        }

        return (
          <p key={field.key} className="text-ink text-sm">
            <span className="text-ink-muted font-semibold">{field.label} · </span>
            {value}
          </p>
        );
      })}
    </div>
  );
}
