'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Pencil } from 'lucide-react';
import type { BlueprintSectionInitial } from '@/components/blueprint-edit-panel';

const BlueprintEditPanel = dynamic(
  () => import('@/components/blueprint-edit-panel').then((m) => m.BlueprintEditPanel),
  { ssr: false },
);

export function BlueprintEditLauncher({
  blueprintContentId,
  slug,
  locale,
  initial,
}: {
  blueprintContentId: string;
  slug: string;
  locale: string;
  initial: BlueprintSectionInitial;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  function close() {
    setOpen(false);
    router.refresh();
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
      >
        <Pencil size={14} aria-hidden="true" />
        Edit sections
      </button>
      {open && (
        <BlueprintEditPanel
          blueprintContentId={blueprintContentId}
          slug={slug}
          locale={locale}
          initial={initial}
          onClose={close}
        />
      )}
    </>
  );
}
