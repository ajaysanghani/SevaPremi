'use client';

import { EditPanel } from '@/components/edit-panel';
import { CollectionMetaForm } from '@/app/[locale]/admin/blueprints/collections/_components/CollectionMetaForm';
import {
  CollectionItemsManager,
  type CollectionItem,
} from '@/app/[locale]/admin/blueprints/collections/_components/CollectionItemsManager';

export type CollectionInitial = {
  slug: string;
  title: string;
  description_md: string | null;
  status: string;
  position: number;
};

// In-page collection editor (P3.15 Slice 2) — reuses the admin metadata form +
// items manager. Lazy-loaded by the launcher so it stays out of the public bundle.
export function CollectionEditPanel({
  collectionId,
  locale,
  initial,
  initialItems,
  onClose,
}: {
  collectionId: string;
  locale: string;
  initial: CollectionInitial;
  initialItems: CollectionItem[];
  onClose: () => void;
}) {
  return (
    <EditPanel open title="Edit collection" onClose={onClose}>
      <div className="space-y-5">
        <CollectionMetaForm locale={locale} collectionId={collectionId} initial={initial} />
        <CollectionItemsManager
          locale={locale}
          collectionId={collectionId}
          initialItems={initialItems}
        />
      </div>
    </EditPanel>
  );
}
