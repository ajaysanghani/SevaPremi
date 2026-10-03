'use client';

import { EditPanel } from '@/components/edit-panel';
import { BlueprintSectionEditor } from '@/app/[locale]/solution-blueprints/[slug]/edit/BlueprintSectionEditor';

export type BlueprintSectionInitial = Record<
  string,
  { body_md: string; status: string; data: Record<string, unknown> }
>;

// In-page blueprint section editor (P3.15 Slice 3) — reuses the /edit section
// editor inside a wide panel; lazy-loaded by the launcher.
export function BlueprintEditPanel({
  blueprintContentId,
  slug,
  locale,
  initial,
  onClose,
}: {
  blueprintContentId: string;
  slug: string;
  locale: string;
  initial: BlueprintSectionInitial;
  onClose: () => void;
}) {
  return (
    <EditPanel open size="wide" title="Edit blueprint content" onClose={onClose}>
      <BlueprintSectionEditor
        blueprintContentId={blueprintContentId}
        slug={slug}
        locale={locale}
        initial={initial}
      />
    </EditPanel>
  );
}
