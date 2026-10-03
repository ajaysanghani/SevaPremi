'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MapPin, Plus, Search, X } from 'lucide-react';
import { DialogPortal, useInertBackground } from '@/components/dialog-shell';
import { Link } from '@/i18n/routing';
import { createLocality, type TaxonomyAddResult } from '@/lib/taxonomy/actions';
import {
  AddLocalityFormSchema,
  memberInsertableLocationTypesByClass,
  type AddLocalityForm,
} from '@sevapremi/validators';

type ParentLocality = {
  id: string;
  name: string;
  slug: string;
};

// Member-insertable, non-legacy types grouped by class (Settlement /
// Subdivision) — official administrative/local-body units are editorial/
// LGD-import-only (localities_insert_member RLS floor). Static, computed once.
const LOCATION_TYPE_GROUPS = memberInsertableLocationTypesByClass();

type Props = {
  triggerClassName?: string;
  triggerLabel?: string;
  prefillName?: string;
  onAdded?: (result: TaxonomyAddResult & { ok: true }) => void;
};

export function AddLocalityDialog({
  triggerClassName,
  triggerLabel = 'Add a locality',
  prefillName,
  onAdded,
}: Props) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<TaxonomyAddResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [parentQuery, setParentQuery] = useState('');
  const [parentResults, setParentResults] = useState<ParentLocality[]>([]);
  const [selectedParent, setSelectedParent] = useState<ParentLocality | null>(null);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<AddLocalityForm>({
    resolver: zodResolver(AddLocalityFormSchema),
    defaultValues: { name: prefillName ?? '', layer: 'locality' },
  });

  useInertBackground(open);

  // Debounced parent locality search
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (parentQuery.trim().length < 2) {
      setParentResults([]);
      return;
    }
    timerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/localities/search?q=${encodeURIComponent(parentQuery.trim())}&limit=8`,
        );
        if (res.ok) {
          const json = (await res.json()) as { localities: ParentLocality[] };
          setParentResults(json.localities ?? []);
        }
      } catch {
        setParentResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [parentQuery]);

  function selectParent(loc: ParentLocality) {
    setSelectedParent(loc);
    setValue('parentId', loc.id, { shouldValidate: true });
    setParentQuery(loc.name);
    setParentResults([]);
  }

  function clearParent() {
    setSelectedParent(null);
    setValue('parentId', '' as unknown as string);
    setParentQuery('');
    setParentResults([]);
  }

  function handleOpen() {
    setResult(null);
    reset({ name: prefillName ?? '', layer: 'locality' });
    clearParent();
    setOpen(true);
    setTimeout(() => firstInputRef.current?.focus(), 50);
  }

  function handleClose() {
    setOpen(false);
    setResult(null);
    reset();
    clearParent();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') handleClose();
  }

  function onSubmit(data: AddLocalityForm) {
    startTransition(async () => {
      const res = await createLocality(data);
      setResult(res);
      if (res.ok) onAdded?.(res);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={
          triggerClassName ??
          'inline-flex min-h-[44px] items-center gap-2 rounded-full border border-emerald-600 px-5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400'
        }
      >
        <Plus size={15} aria-hidden="true" />
        {triggerLabel}
      </button>

      {open && (
        <DialogPortal>
          <div
            className="fixed inset-0 z-50 bg-black/40"
            aria-hidden="true"
            onClick={handleClose}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-loc-title"
            onKeyDown={onKeyDown}
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="add-loc-title"
                className="flex items-center gap-2 text-base font-semibold text-gray-900"
              >
                <MapPin size={16} className="text-emerald-700" aria-hidden="true" />
                Add a locality
              </h2>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close dialog"
                className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {result?.ok ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-700">
                  <span className="font-semibold text-emerald-700">{result.label}</span> is now on
                  the map.
                </p>
                <Link
                  href={result.hubUrl as never}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                  onClick={handleClose}
                >
                  View {result.label}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    reset({ name: '', layer: 'locality' });
                    clearParent();
                    setTimeout(() => firstInputRef.current?.focus(), 50);
                  }}
                  className="ml-3 text-sm text-gray-500 underline hover:text-gray-700"
                >
                  Add another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                {/* Name */}
                <div>
                  <label
                    htmlFor="loc-name"
                    className="mb-1.5 block text-sm font-medium text-gray-700"
                  >
                    Locality name
                  </label>
                  <input
                    id="loc-name"
                    type="text"
                    autoComplete="off"
                    placeholder="e.g. Kanakapura, Bidadi…"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-300"
                    aria-describedby={errors.name ? 'loc-name-error' : undefined}
                    {...register('name')}
                    ref={(el) => {
                      register('name').ref(el);
                      (firstInputRef as React.MutableRefObject<HTMLInputElement | null>).current =
                        el;
                    }}
                  />
                  {errors.name && (
                    <p id="loc-name-error" role="alert" className="mt-1 text-xs text-red-600">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                {/* Type */}
                <div>
                  <fieldset>
                    <legend className="mb-1.5 text-sm font-medium text-gray-700">Type</legend>
                    <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
                      {LOCATION_TYPE_GROUPS.map((group) => (
                        <div key={group.class}>
                          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                            {group.label}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {group.options.map((option) => {
                              const checked = watch('layer') === option.value;
                              return (
                                <label
                                  key={option.value}
                                  className={[
                                    'flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition',
                                    checked
                                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                      : 'border-gray-200 text-gray-700 hover:border-gray-300',
                                  ].join(' ')}
                                >
                                  <input
                                    type="radio"
                                    value={option.value}
                                    className="sr-only"
                                    {...register('layer')}
                                  />
                                  {option.label}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                    {errors.layer && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {errors.layer.message}
                      </p>
                    )}
                  </fieldset>
                </div>

                {/* Parent picker */}
                <div>
                  <label
                    htmlFor="loc-parent"
                    className="mb-1.5 block text-sm font-medium text-gray-700"
                  >
                    Part of (city / district) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      aria-hidden="true"
                    />
                    <input
                      id="loc-parent"
                      type="text"
                      role="combobox"
                      autoComplete="off"
                      placeholder="Search cities, districts…"
                      value={parentQuery}
                      onChange={(e) => {
                        setParentQuery(e.target.value);
                        if (selectedParent) clearParent();
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-9 pr-4 text-sm outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-300"
                      aria-describedby={errors.parentId ? 'loc-parent-error' : undefined}
                      aria-autocomplete="list"
                      aria-expanded={parentResults.length > 0}
                      aria-controls="loc-parent-results"
                    />
                    {selectedParent && (
                      <button
                        type="button"
                        onClick={clearParent}
                        aria-label="Clear parent selection"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {searching && <p className="mt-1 text-xs text-gray-400">Searching…</p>}
                  {parentResults.length > 0 && (
                    <ul
                      id="loc-parent-results"
                      role="listbox"
                      aria-label="Parent locality options"
                      className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg"
                    >
                      {parentResults.map((loc) => (
                        <li
                          key={loc.id}
                          role="option"
                          aria-selected={selectedParent?.id === loc.id}
                        >
                          <button
                            type="button"
                            onClick={() => selectParent(loc)}
                            className="flex min-h-[44px] w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-gray-50"
                          >
                            <MapPin
                              size={12}
                              className="shrink-0 text-gray-400"
                              aria-hidden="true"
                            />
                            {loc.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!searching &&
                    parentQuery.length >= 2 &&
                    !selectedParent &&
                    parentResults.length === 0 && (
                      <p className="mt-1 text-xs text-gray-400">No matching localities found.</p>
                    )}
                  {/* Hidden input so RHF sees the parentId value */}
                  <input type="hidden" {...register('parentId')} />
                  {errors.parentId && (
                    <p id="loc-parent-error" role="alert" className="mt-1 text-xs text-red-600">
                      {errors.parentId.message}
                    </p>
                  )}
                </div>

                {result && !result.ok && (
                  <div className="rounded-xl bg-amber-50 px-4 py-3" role="alert">
                    <p className="text-sm text-amber-800">{result.error}</p>
                    {result.collision && result.existingSlug && (
                      <Link
                        href={`/localities/${result.existingSlug}` as never}
                        className="mt-1 inline-block text-sm font-medium text-emerald-700 underline hover:text-emerald-900"
                        onClick={handleClose}
                      >
                        View existing locality →
                      </Link>
                    )}
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-60"
                  >
                    {isPending ? 'Adding…' : 'Add locality'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </DialogPortal>
      )}
    </>
  );
}
