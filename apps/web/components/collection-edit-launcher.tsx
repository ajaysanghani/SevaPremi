'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Pencil } from 'lucide-react';
import type { CollectionItem } from '@/app/[locale]/admin/blueprints/collections/_components/CollectionItemsManager';
import type { CollectionInitial } from '@/components/collection-edit-panel';

const CollectionEditPanel = dynamic(
  () => import('@/components/collection-edit-panel').then((m) => m.CollectionEditPanel),
  { ssr: false },
);

export function CollectionEditLauncher({
  collectionId,
  locale,
  initial,
  initialItems,
}: {
  collectionId: string;
  locale: string;
  initial: CollectionInitial;
  initialItems: CollectionItem[];
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  // Refresh on close so metadata/item edits reflect on the public page.
  function close() {
    setOpen(false);
    router.refresh();
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Edit collection
      </button>
      {open && (
        <CollectionEditPanel
          collectionId={collectionId}
          locale={locale}
          initial={initial}
          initialItems={initialItems}
          onClose={close}
        />
      )}
    </>
  );
}
