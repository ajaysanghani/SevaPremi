'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { Button, cn } from '@sevapremi/ui';
import type { Foundation } from '../content';
import { useMissionTrack } from './analytics';

/** The seven foundations as stops on one path: a tab list whose panels are all in the HTML. */
export function FoundationPath({ items, locale }: { items: Foundation[]; locale: string }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const track = useMissionTrack(locale);

  function open(index: number, focus = false) {
    const next = (index + items.length) % items.length;
    setActive(next);
    if (focus) tabs.current[next]?.focus();
    track('mission_foundation_opened', { foundation: items[next]?.id ?? '' });
  }

  function onKeyDown(e: KeyboardEvent) {
    const target = {
      ArrowRight: active + 1,
      ArrowDown: active + 1,
      ArrowLeft: active - 1,
      ArrowUp: active - 1,
      Home: 0,
      End: items.length - 1,
    }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    open(target, true);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[20rem_1fr] lg:gap-14">
      <div
        role="tablist"
        aria-label="The seven foundations"
        onKeyDown={onKeyDown}
        className="relative flex justify-between lg:flex-col lg:justify-start lg:gap-2"
      >
        <span
          aria-hidden="true"
          className="bg-sevapremi-saffronRule absolute left-5 right-5 top-[1.3rem] h-0.5 lg:bottom-6 lg:left-[1.3rem] lg:right-auto lg:top-6 lg:h-auto lg:w-0.5"
        />
        {items.map((f, i) => (
          <button
            key={f.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`foundation-tab-${f.id}`}
            aria-selected={i === active}
            aria-controls={`foundation-panel-${f.id}`}
            aria-label={f.name}
            tabIndex={i === active ? 0 : -1}
            onClick={() => open(i)}
            className="focus-visible:outline-ring group relative flex min-h-[44px] min-w-[44px] items-center gap-4 rounded-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span
              className={cn(
                'font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold transition-colors',
                i === active
                  ? 'border-sevapremi-indigoDeep bg-sevapremi-indigoDeep text-white'
                  : 'border-sevapremi-saffronRule bg-surface text-ink group-hover:bg-saffron-100',
              )}
            >
              {i + 1}
            </span>
            <span
              className={cn(
                'hidden text-base lg:block',
                i === active ? 'text-ink font-bold' : 'text-ink-muted group-hover:text-ink',
              )}
            >
              {f.name}
            </span>
          </button>
        ))}
      </div>

      <div>
        {items.map((f, i) => (
          <div
            key={f.id}
            role="tabpanel"
            id={`foundation-panel-${f.id}`}
            aria-labelledby={`foundation-tab-${f.id}`}
            hidden={i !== active}
            tabIndex={0}
            className="focus-visible:outline-ring rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8"
          >
            <h3 className="font-display text-title sm:text-title-lg text-ink font-bold">
              {f.name}: {f.ask}
            </h3>
            <p className="text-ink mt-2 text-lg leading-relaxed">{f.lead}</p>
            <ul className="mt-5 space-y-3">
              {f.questions.map((q) => (
                <li
                  key={q}
                  className="border-brand-300 text-ink border-l-4 pl-4 text-base leading-relaxed"
                >
                  {q}
                </li>
              ))}
            </ul>
            <dl className="mt-7 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-brand-700 text-sm font-semibold">A lake group might say</dt>
                <dd className="text-ink-muted mt-1 text-base leading-relaxed">{f.social}</dd>
              </div>
              <div>
                <dt className="text-terracotta-700 text-sm font-semibold">
                  A tiffin service might say
                </dt>
                <dd className="text-ink-muted mt-1 text-base leading-relaxed">{f.business}</dd>
              </div>
            </dl>
          </div>
        ))}
        <div className="mt-8 flex gap-3">
          <Button
            variant="outline"
            tone="indigo"
            disabled={active === 0}
            onClick={() => open(active - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            tone="indigo"
            disabled={active === items.length - 1}
            onClick={() => open(active + 1)}
          >
            Next foundation
          </Button>
        </div>
      </div>
    </div>
  );
}
