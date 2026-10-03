'use client';

import { useRef, useState } from 'react';
import { Check, ChevronRight, Search, X } from 'lucide-react';
import type { CategoryOption, TagOption } from './_welcome-constants';

type Props = {
  categories: CategoryOption[];
  selectedCategoryIds: string[];
  onToggleCategory: (id: string) => void;
  selectedTags: TagOption[];
  onAddTag: (tag: TagOption) => void;
  onRemoveTag: (id: string) => void;
  onNext: () => void;
};

export function WelcomeStep1({
  categories,
  selectedCategoryIds,
  onToggleCategory,
  selectedTags,
  onAddTag,
  onRemoveTag,
  onNext,
}: Props) {
  const [tagQuery, setTagQuery] = useState('');
  const [tagResults, setTagResults] = useState<TagOption[]>([]);
  const tagTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleTagQueryChange(q: string) {
    setTagQuery(q);
    if (tagTimerRef.current) clearTimeout(tagTimerRef.current);
    if (q.trim().length < 2) {
      setTagResults([]);
      return;
    }
    tagTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/tags/search?q=${encodeURIComponent(q.trim())}&limit=10`);
        if (!res.ok) return;
        const data: { tags: TagOption[] } = await res.json();
        const alreadyAdded = new Set(selectedTags.map((t) => t.id));
        setTagResults((data.tags ?? []).filter((t) => !alreadyAdded.has(t.id)));
      } catch {
        // ignore search errors
      }
    }, 300);
  }

  function handleAddTag(tag: TagOption) {
    onAddTag(tag);
    setTagQuery('');
    setTagResults([]);
  }

  return (
    <div className="w-full max-w-2xl">
      <h1 className="mb-2 text-2xl font-bold text-neutral-900">What do you care about?</h1>
      <p className="mb-1 text-neutral-600">Pick the areas where you want to make an impact.</p>
      <p className="mb-6 text-xs text-neutral-400">You can always change these later.</p>

      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((cat) => {
          const isSelected = selectedCategoryIds.includes(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onToggleCategory(cat.id)}
              aria-pressed={isSelected}
              className={[
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-4 py-1.5 text-sm font-medium transition-all',
                isSelected
                  ? 'border-brand-600 bg-brand-50 text-brand-800'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300',
              ].join(' ')}
            >
              {isSelected && <Check size={13} strokeWidth={3} aria-hidden="true" />}
              {cat.icon && (
                <span aria-hidden="true" className="text-base leading-none">
                  {cat.icon}
                </span>
              )}
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-neutral-700">Add specific topics</p>
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search topics…"
            value={tagQuery}
            onChange={(e) => handleTagQueryChange(e.target.value)}
            className="w-full rounded-lg border border-neutral-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-neutral-400 focus:ring-1 focus:ring-neutral-300"
          />
        </div>

        {tagResults.length > 0 && (
          <ul className="mt-1.5 overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm">
            {tagResults.map((tag) => (
              <li key={tag.id}>
                <button
                  type="button"
                  onClick={() => handleAddTag(tag)}
                  className="flex w-full items-center px-4 py-2.5 text-left text-sm text-neutral-700 hover:bg-neutral-50"
                >
                  #{tag.label}
                </button>
              </li>
            ))}
          </ul>
        )}

        {selectedTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {selectedTags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-sm text-neutral-700"
              >
                #{tag.label}
                <button
                  type="button"
                  onClick={() => onRemoveTag(tag.id)}
                  aria-label={`Remove #${tag.label}`}
                  className="-mr-0.5 rounded-full p-0.5 hover:bg-neutral-200"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onNext}
          className="text-sm text-neutral-400 underline hover:text-neutral-600"
        >
          Skip for now
        </button>
        <button
          type="button"
          onClick={onNext}
          className="bg-brand-600 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
