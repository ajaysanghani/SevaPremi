import type { ReactNode } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Info,
  Mail,
  Phone,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Card, SectionHeader, buttonVariants, chipVariants, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { sectionId, type DeckPage, type DeckSection } from '@/lib/decks/schema';

export const SHELL = 'mx-auto max-w-5xl px-4 sm:px-6 lg:px-8';
export const PROSE = 'mx-auto max-w-3xl px-4 sm:px-6 lg:px-8';

const NUMBER_CHIP =
  'bg-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold';
export const TEXT_LINK =
  'text-sevapremi-indigoDeep decoration-sevapremi-indigoDeep/40 hover:decoration-sevapremi-indigoDeep focus-visible:outline-ring inline-flex min-h-[44px] items-center gap-1.5 font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';
const H3 = 'font-display text-subhead text-ink font-bold';

/** Kinds that read best in the narrow prose column. */
const NARROW = new Set<DeckSection['kind']>(['ladder', 'actions', 'pledge', 'references', 'quote']);

type DeckSectionViewProps = {
  deck: DeckPage;
  section: DeckSection;
  /** Alternates the band colour down the page. */
  tinted: boolean;
  /** Where the references group's `lang` must be pinned (the Hindi deck cites English sources). */
  referencesLang?: 'en';
};

/** One slide of the deck, rendered as a page section. */
export function DeckSectionView({ deck, section, tinted, referencesLang }: DeckSectionViewProps) {
  const headingId = `${sectionId(section.n)}-title`;
  const isQuote = section.kind === 'quote';

  return (
    <section
      id={sectionId(section.n)}
      aria-labelledby={headingId}
      className={cn(
        // No content-visibility:auto here: placeholder heights shift TOC jump targets.
        'scroll-mt-[calc(var(--header-h)+4.5rem)] py-10 sm:py-14',
        isQuote ? 'bg-sevapremi-indigoDeep/5' : tinted ? 'bg-surface' : undefined,
      )}
    >
      <div className={NARROW.has(section.kind) ? PROSE : SHELL}>
        <p className="text-ink-muted text-meta mb-2 flex flex-wrap items-center gap-2">
          {!section.extension ? (
            <span>
              {deck.slideLabel} {section.n}
            </span>
          ) : null}
          {section.eyebrow ? (
            <span className={chipVariants({ tone: 'label' })}>{section.eyebrow}</span>
          ) : null}
        </p>

        {isQuote ? (
          <h2 id={headingId} className="font-display text-title sm:text-display text-ink font-bold">
            {section.title}
          </h2>
        ) : (
          <SectionHeader tone="saffron" headingId={headingId} title={section.title} />
        )}
        {section.lead ? (
          <p className="text-ink-muted text-body -mt-2 mb-6 max-w-2xl">{section.lead}</p>
        ) : null}

        <SectionBody deck={deck} section={section} referencesLang={referencesLang} />

        {section.closing ? (
          <p className="font-display text-heading text-ink mt-6 max-w-2xl font-semibold">
            {section.closing}
          </p>
        ) : null}
        {section.link ? (
          <Link href={section.link.href} className={cn(TEXT_LINK, 'mt-4')}>
            {section.link.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : null}
        {section.sources ? (
          <p className="text-ink-muted text-meta mt-6 max-w-3xl">{section.sources}</p>
        ) : null}
      </div>
    </section>
  );
}

function SectionBody({
  deck,
  section,
  referencesLang,
}: {
  deck: DeckPage;
  section: DeckSection;
  referencesLang?: 'en';
}): ReactNode {
  switch (section.kind) {
    case 'title':
      return null;

    case 'stats':
      return (
        <>
          <dl
            className={cn(
              'grid gap-3',
              section.stats.length === 4 ? 'grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3',
            )}
          >
            {section.stats.map((s, i) => (
              <Card
                key={`${i}-${s.value}`}
                interactive={false}
                className="flex-col-reverse gap-1 p-4 sm:p-5"
              >
                <dt className="text-ink-muted text-meta">{s.label}</dt>
                <dd className="font-display text-title sm:text-title-lg text-sevapremi-indigoDeep font-bold tabular-nums">
                  {s.value}
                </dd>
              </Card>
            ))}
          </dl>
          {section.note ? (
            <p className="text-ink-muted text-meta mt-3 max-w-3xl">{section.note}</p>
          ) : null}
          {section.callouts ? <Callouts items={section.callouts} /> : null}
          {section.box ? (
            <Card interactive={false} className="mt-5 flex-col p-5">
              <h3 className={H3}>{section.box.title}</h3>
              <ul className="text-ink text-body mt-3 grid gap-2 sm:grid-cols-2">
                {section.box.items.map((item) => (
                  <li key={item} className="bg-surface-sunken rounded-lg px-3 py-2">
                    {item}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </>
      );

    case 'ladder':
      return (
        <>
          {section.ends ? <EndLabel>{section.ends.low}</EndLabel> : null}
          <ol className="mt-2">
            {section.steps.map((step, i) => (
              <li key={`${i}-${step.label}`} className="flex gap-4">
                <div className="flex flex-col items-center" aria-hidden="true">
                  <span className={NUMBER_CHIP}>{i + 1}</span>
                  {i < section.steps.length - 1 ? (
                    <span className="bg-sevapremi-indigoDeep/20 my-1 w-0.5 flex-1" />
                  ) : null}
                </div>
                <div className="min-w-0 pb-6">
                  <h3 className={cn(H3, 'mt-1.5')}>{step.label}</h3>
                  <p className="text-ink text-body mt-1">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          {section.ends ? <EndLabel>{section.ends.high}</EndLabel> : null}
          {section.callouts ? <Callouts items={section.callouts} /> : null}
        </>
      );

    case 'cards': {
      const flow = section.style === 'flow';
      return (
        <>
          <ol
            className={cn(
              'grid gap-4',
              flow ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2',
              !flow && section.items.length === 5 && 'lg:grid-cols-5',
              !flow && section.items.length === 3 && 'lg:grid-cols-3',
              !flow && section.items.length === 6 && 'lg:grid-cols-3',
            )}
          >
            {section.items.map((item, i) => (
              <li key={`${i}-${item.title}`} className="flex">
                <Card interactive={false} className="w-full flex-col gap-3 p-5">
                  <div className="flex items-center gap-3">
                    <span className={NUMBER_CHIP} aria-hidden="true">
                      {i + 1}
                    </span>
                    {flow && i < section.items.length - 1 ? (
                      <ArrowRight
                        className="text-sevapremi-indigoDeep/50 ml-auto h-4 w-4"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <h3 className={H3}>{item.title}</h3>
                  {item.body ? <p className="text-ink text-body">{item.body}</p> : null}
                </Card>
              </li>
            ))}
          </ol>
          {section.note ? (
            <p className="text-ink-muted text-meta mt-4 flex max-w-3xl items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {section.note}
            </p>
          ) : null}
        </>
      );
    }

    case 'columns':
      return (
        <div className="grid gap-4 md:grid-cols-2">
          {section.columns.map((col) => (
            <Card key={col.title} interactive={false} className="flex-col p-5">
              <h3 className={H3}>{col.title}</h3>
              <ul className="text-ink text-body mt-3 list-disc space-y-2 pl-5">
                {col.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      );

    case 'spirals':
      return (
        <div className="grid gap-4 md:grid-cols-2">
          {section.spirals.map((spiral) => {
            const down = spiral.direction === 'down';
            const Icon = down ? TrendingDown : TrendingUp;
            return (
              <Card
                key={spiral.title}
                interactive={false}
                className={cn('flex-col p-5', down ? 'bg-sevapremi-terracotta/5' : 'bg-brand-50')}
              >
                <h3
                  className={cn(
                    'font-display text-heading flex items-center gap-2 font-bold',
                    down ? 'text-terracotta-700' : 'text-brand-800',
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {spiral.title}
                </h3>
                <ol className="mt-4">
                  {spiral.steps.map((step, i) => (
                    <li key={step} className="flex flex-col items-start">
                      <p className="bg-surface-raised text-ink text-body w-full rounded-lg px-3 py-2 ring-1 ring-black/5">
                        {step}
                      </p>
                      {i < spiral.steps.length - 1 ? (
                        <ArrowDown
                          className="text-ink-muted mx-3 my-1 h-4 w-4"
                          aria-hidden="true"
                        />
                      ) : (
                        <RotateCcw
                          className="text-ink-muted mx-3 mt-2 h-4 w-4"
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  ))}
                </ol>
              </Card>
            );
          })}
        </div>
      );

    case 'rows':
      return (
        <ul className="grid gap-4 md:grid-cols-2">
          {section.rows.map((row) => (
            <li key={row.label} className="flex">
              <Card interactive={false} className="w-full flex-col gap-3 p-5">
                <h3 className={H3}>{row.label}</h3>
                <p className="text-ink-muted text-body">
                  <span className="text-ink-muted text-meta block font-semibold">
                    {section.headers.from}
                  </span>
                  {row.from}
                </p>
                <ArrowDown className="text-sevapremi-indigoDeep/60 h-4 w-4" aria-hidden="true" />
                <p className="text-ink text-body">
                  <span className="text-sevapremi-indigoDeep text-meta block font-semibold">
                    {section.headers.to}
                  </span>
                  {row.to}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      );

    case 'pair':
      return (
        <div
          className={cn(
            'grid items-stretch gap-4',
            section.joiner ? 'md:grid-cols-[1fr_auto_1fr]' : 'md:grid-cols-2',
          )}
        >
          {section.panels.map((panel, i) => (
            <PairPanel
              key={panel.title}
              panel={panel}
              joiner={i === 1 ? section.joiner : undefined}
            />
          ))}
        </div>
      );

    case 'days':
      return (
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {section.days.map((day) => (
            <li key={day.label} className="flex">
              <Card interactive={false} className="w-full flex-col gap-2 p-4">
                <h3 className="font-display text-sevapremi-indigoDeep text-subhead font-bold">
                  {day.label}
                </h3>
                <p className="text-ink text-body">{day.text}</p>
              </Card>
            </li>
          ))}
        </ol>
      );

    case 'quote':
      return (
        <div className="mt-4 space-y-2">
          {section.lines.map((line, i) => (
            <p
              key={`${i}-${line}`}
              className={cn(
                'text-ink',
                i === section.lines.length - 1 && section.lines.length > 2
                  ? 'text-body text-ink-muted mt-4'
                  : 'font-display text-heading sm:text-title',
              )}
            >
              {line}
            </p>
          ))}
        </div>
      );

    case 'actions':
      return (
        <>
          <ol className="space-y-3">
            {section.items.map((item, i) => (
              <li
                key={item}
                className="bg-surface-raised ring-border flex gap-4 rounded-2xl p-4 ring-1 sm:p-5"
              >
                <span className={NUMBER_CHIP} aria-hidden="true">
                  {i + 1}
                </span>
                <p className="text-ink text-body self-center">{item}</p>
              </li>
            ))}
          </ol>
          <p className="text-ink-muted text-meta mt-5 flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {section.caution}
          </p>
        </>
      );

    case 'pledge':
      return (
        <>
          <figure className="border-sevapremi-indigoDeep/15 bg-sevapremi-indigoDeep/5 rounded-2xl border p-6 sm:p-8">
            <figcaption className="text-ink-muted text-meta font-semibold">
              {section.pledgeLabel}
            </figcaption>
            <blockquote className="font-display text-ink mt-3 text-xl font-semibold leading-snug sm:text-2xl">
              “{section.pledgeText}”
            </blockquote>
          </figure>
          <h3 className={cn(H3, 'mt-6')}>{section.stepsTitle}</h3>
          <ol className="mt-3 space-y-3">
            {section.steps.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className={NUMBER_CHIP} aria-hidden="true">
                  {i + 1}
                </span>
                <p className="text-ink text-body self-center">{step}</p>
              </li>
            ))}
          </ol>
          <p className="text-ink text-body mt-5">{section.unitNote}</p>
          <Link
            href={deck.pledgePath}
            className={cn(buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' }), 'mt-6')}
          >
            {section.ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </>
      );

    case 'helplines':
      // TODO(P4.19): when /digital-balance/get-help ships, link it from here — slide 28's
      // referral content is P4.19's Tier-2 model (.claude/plans/p4.19-digital-balance-program.md §5.3).
      return (
        <>
          <ul className="grid gap-4 md:grid-cols-3">
            {section.services.map((s) => (
              <li key={s.name} className="flex">
                <Card interactive={false} className="w-full flex-col gap-3 p-5">
                  <h3 className={H3}>{s.name}</h3>
                  <p className="text-ink-muted text-meta">{s.detail}</p>
                  {s.phones.length > 0 || s.email ? (
                    <ul className="mt-auto flex flex-col">
                      {s.phones.map((p) => (
                        <li key={p.tel}>
                          <a href={`tel:${p.tel}`} className={TEXT_LINK}>
                            <Phone className="h-4 w-4" aria-hidden="true" />
                            <span className="tabular-nums">{p.label}</span>
                          </a>
                        </li>
                      ))}
                      {s.email ? (
                        <li>
                          <a href={`mailto:${s.email}`} className={cn(TEXT_LINK, 'break-all')}>
                            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {s.email}
                          </a>
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className={H3}>{section.whenTitle}</h3>
              <ul className="text-ink text-body mt-3 list-disc space-y-2 pl-5">
                {section.when.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
            <p className="bg-surface-sunken ring-border text-ink text-body flex items-start gap-2 self-start rounded-2xl p-5 ring-1">
              <Info className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
              {section.verifyNote}
            </p>
          </div>
        </>
      );

    case 'references':
      return (
        <ol className="text-ink-muted text-meta list-decimal space-y-2 pl-5" lang={referencesLang}>
          {section.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      );
  }
}

function Callouts({ items }: { items: string[] }) {
  return items.map((c) => (
    <p
      key={c}
      className="border-sevapremi-saffronRule bg-surface-raised text-ink text-body mt-5 max-w-3xl rounded-r-xl border-l-4 p-4"
    >
      {c}
    </p>
  ));
}

function EndLabel({ children }: { children: ReactNode }) {
  return (
    <p className={cn(chipVariants({ tone: 'label' }), 'my-2 px-3 py-1 text-sm')}>{children}</p>
  );
}

function PairPanel({
  panel,
  joiner,
}: {
  panel: { title: string; subtitle?: string; lines: string[] };
  joiner?: string;
}) {
  return (
    <>
      {joiner ? (
        <p className="font-display text-heading text-ink-muted self-center justify-self-center font-bold">
          {joiner}
        </p>
      ) : null}
      <Card interactive={false} className="flex-col p-5 sm:p-6">
        <h3 className="font-display text-title text-sevapremi-indigoDeep font-bold">
          {panel.title}
        </h3>
        {panel.subtitle ? (
          <p className="text-ink text-subhead font-semibold">{panel.subtitle}</p>
        ) : null}
        <div className="text-ink text-body mt-3 space-y-1">
          {panel.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </Card>
    </>
  );
}
