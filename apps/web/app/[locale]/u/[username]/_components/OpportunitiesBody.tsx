import { Chip } from '@sevapremi/ui';
import {
  SEEKING_KIND_LABELS,
  type OpportunityStatus,
  type OpportunityVisibility,
  type SeekingKind,
} from '@sevapremi/validators';

// Visitor-facing list for the Opportunities section (P4 Slice G, ADR 019).
// Pure presentation — the server page passes only rows the viewer may see
// (RLS returns public+active asks to non-owners).

export type OpportunityItem = {
  seeking_kind: SeekingKind;
  description: string;
  status: OpportunityStatus;
  visibility: OpportunityVisibility;
};

export function OpportunitiesBody({ items }: { items: OpportunityItem[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li
          key={item.seeking_kind}
          className="bg-surface-raised rounded-2xl px-4 py-3 ring-1 ring-black/5"
        >
          <Chip tone="cta">{SEEKING_KIND_LABELS[item.seeking_kind]}</Chip>
          <p className="text-ink mt-2 text-sm leading-relaxed">{item.description}</p>
        </li>
      ))}
    </ul>
  );
}
