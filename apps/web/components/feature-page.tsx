import type { Metadata } from 'next';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Mail,
  MessageCircle,
  Phone,
  Users,
} from 'lucide-react';
import { buttonVariants, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { JsonLd } from '@/components/json-ld';
import { WaitlistLinks } from '@/components/waitlist-links';
import { CONTACT_EMAIL, WHATSAPP_COMMUNITY_URL, waContactUrl } from '@/lib/constants';
import { PERSONA_LABELS } from '@/lib/features';
import type {
  FeatureAction,
  FeaturePageContent,
  FeatureSection,
  FeatureSlot,
} from '@/lib/feature-pages/types';
import { INDIA_REGIONS } from '@/lib/localities';
import { canonicalUrl } from '@/lib/seo/canonical';
import { pageMetadata } from '@/lib/seo/page';

export function featurePageMetadata(content: FeaturePageContent, locale: string): Metadata {
  return {
    ...pageMetadata({
      locale,
      path: content.path,
      title: content.seo.title,
      description: content.seo.description,
    }),
    ...(content.indexed ? {} : { robots: { index: false, follow: true } }),
  };
}

const H2 = 'font-display text-title sm:text-title-lg text-ink font-bold tracking-tight';
const BODY = 'text-ink-muted text-body leading-relaxed';

function mailto(subject: string, body?: string): string {
  const params = [`subject=${encodeURIComponent(subject)}`];
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${CONTACT_EMAIL}?${params.join('&')}`;
}

function ActionLink({ action, primary }: { action: FeatureAction; primary: boolean }) {
  const className = buttonVariants({
    variant: primary ? 'solid' : 'outline',
    tone: 'primary',
    size: 'lg',
  });
  switch (action.kind) {
    case 'internal':
      return (
        <Link href={action.href} className={className}>
          {action.label}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      );
    case 'whatsapp':
      return (
        <a
          href={waContactUrl(action.message)}
          target="_blank"
          rel="noopener noreferrer"
          className={className}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {action.label}
        </a>
      );
    case 'community':
      return (
        <a
          href={WHATSAPP_COMMUNITY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={className}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          {action.label}
        </a>
      );
    case 'tel':
      return (
        <a href={`tel:${action.number}`} className={cn(className, 'ph-no-capture')}>
          <Phone className="h-4 w-4" aria-hidden="true" />
          {action.label}
        </a>
      );
    case 'email':
      return (
        <a href={mailto(action.subject, action.body)} className={className}>
          <Mail className="h-4 w-4" aria-hidden="true" />
          {action.label}
        </a>
      );
  }
}

function RegionsSlot() {
  const groups = [
    { kind: 'state', title: `States (${INDIA_REGIONS.filter((r) => r.kind === 'state').length})` },
    {
      kind: 'ut',
      title: `Union territories (${INDIA_REGIONS.filter((r) => r.kind === 'ut').length})`,
    },
  ] as const;
  return (
    <div className="mt-6 grid gap-8">
      {groups.map((g) => (
        <div key={g.kind}>
          <h3 className="text-ink text-heading font-semibold">{g.title}</h3>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {INDIA_REGIONS.filter((r) => r.kind === g.kind).map((r) => (
              <li
                key={r.key}
                className="bg-surface-raised ring-border text-ink rounded-xl px-4 py-3 text-sm ring-1"
              >
                {r.name}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function HelplinesSlot({ slot }: { slot: Extract<FeatureSlot, { kind: 'helplines' }> }) {
  // ph-no-capture keeps PostHog autocapture off these taps.
  return (
    <div className="ph-no-capture mt-6">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {slot.lines.map((line) => (
          <li key={line.number}>
            <a
              href={`tel:${line.number}`}
              className="bg-surface-raised ring-border hover:bg-surface-sunken flex min-h-[44px] items-center gap-4 rounded-2xl px-4 py-3 ring-1 transition"
            >
              <span className="bg-brand-50 text-brand-800 grid h-11 w-11 shrink-0 place-items-center rounded-full">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="text-ink block text-xl font-bold tabular-nums">{line.number}</span>
                <span className="text-ink block text-sm font-medium">{line.label}</span>
                {line.note ? (
                  <span className="text-ink-muted block text-xs">{line.note}</span>
                ) : null}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-ink-muted mt-4 text-sm">Numbers last checked {slot.lastChecked}.</p>
    </div>
  );
}

function Section({ section }: { section: FeatureSection }) {
  return (
    <section id={section.id} aria-labelledby={`${section.id}-heading`} className="scroll-mt-28">
      <h2 id={`${section.id}-heading`} className={H2}>
        {section.title}
      </h2>
      {section.body?.map((p) => (
        <p key={p} className={cn(BODY, 'mt-4 max-w-3xl')}>
          {p}
        </p>
      ))}
      {section.bullets ? (
        <ul className="text-ink-muted mt-4 max-w-3xl list-disc space-y-2 pl-5 leading-relaxed">
          {section.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      ) : null}
      {section.items ? (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {section.items.map((item) => {
            const inner = (
              <>
                <span className="flex flex-wrap items-center gap-2">
                  {item.badge ? (
                    <span className="bg-saffron-100 text-saffron-900 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wider">
                      {item.badge}
                    </span>
                  ) : null}
                  <span className="text-ink font-semibold">{item.title}</span>
                  {item.href ? (
                    <ArrowUpRight className="text-ink-muted h-4 w-4" aria-hidden="true" />
                  ) : null}
                </span>
                <span className="text-ink-muted mt-1 block text-sm leading-relaxed">
                  {item.body}
                </span>
              </>
            );
            const box = 'bg-surface-raised ring-border block h-full rounded-2xl p-5 ring-1';
            return (
              <li key={item.title}>
                {item.href ? (
                  <Link href={item.href} className={cn(box, 'hover:bg-surface-sunken transition')}>
                    {inner}
                  </Link>
                ) : (
                  <div className={box}>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      {section.slot?.kind === 'regions' ? <RegionsSlot /> : null}
      {section.slot?.kind === 'helplines' ? <HelplinesSlot slot={section.slot} /> : null}
      {section.links ? (
        <div className="mt-5 flex flex-wrap gap-2.5">
          {section.links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-ink ring-border bg-surface-raised hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-sm font-medium ring-1 transition"
            >
              {l.label}
              <ArrowUpRight className="text-ink-muted h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function LinkCards({ links }: { links: FeaturePageContent['siblings'] }) {
  return (
    <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      {links.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className="bg-surface-raised ring-border hover:bg-surface-sunken flex h-full flex-col rounded-2xl p-5 ring-1 transition"
          >
            <span className="text-brand-800 inline-flex items-center gap-1.5 font-semibold">
              {l.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-ink-muted mt-1 text-sm leading-relaxed">{l.body}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The shared layout for the static feature pages (lib/feature-pages/*). */
export function FeaturePage({ content, locale }: { content: FeaturePageContent; locale: string }) {
  const url = canonicalUrl(locale, content.path);
  const home = canonicalUrl(locale, '/');
  const hasRegions = content.sections.some((s) => s.slot?.kind === 'regions');

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: content.seo.title,
      description: content.seo.description,
      inLanguage: 'en-IN',
      isPartOf: { '@type': 'WebSite', name: 'SevaPremi', url: home },
      audience: content.personas.map((p) => ({
        '@type': 'Audience',
        audienceType: PERSONA_LABELS[p.key],
      })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: home },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Explore',
          item: canonicalUrl(locale, '/explore'),
        },
        { '@type': 'ListItem', position: 3, name: content.name, item: url },
      ],
    },
  ];
  if (content.faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: content.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  if (hasRegions) {
    graph.push({
      '@type': 'ItemList',
      name: 'States and union territories of India',
      numberOfItems: INDIA_REGIONS.length,
      itemListElement: INDIA_REGIONS.map((r, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'AdministrativeArea',
          name: r.name,
          containedInPlace: { '@type': 'Country', name: 'India' },
        },
      })),
    });
  }

  return (
    <main className="bg-surface">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': graph }} />

      <section className="border-border border-b">
        <div className="mx-auto max-w-5xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
          <nav aria-label="Breadcrumb">
            <ol className="text-ink-muted text-meta flex flex-wrap items-center gap-1">
              <li>
                <Link href="/" className="hover:text-ink">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li>
                <Link href="/explore" className="hover:text-ink">
                  Explore
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li aria-current="page" className="text-ink">
                {content.name}
              </li>
            </ol>
          </nav>

          <div className="mt-6 flex flex-col gap-6 sm:mt-8">
            <span className="bg-saffron-100 text-saffron-900 text-meta w-fit rounded-full px-3 py-1 font-semibold">
              Early access
            </span>
            <h1 className="font-display text-display sm:text-display-lg text-ink max-w-3xl font-bold tracking-tight">
              {content.h1}
            </h1>
            <p className="text-ink-muted text-subhead max-w-2xl leading-relaxed sm:text-lg">
              {content.promise}
            </p>
            <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ActionLink action={content.ctas[0]} primary />
              <ActionLink action={content.ctas[1]} primary={false} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-14 px-4 pb-20 pt-12 sm:space-y-20 sm:px-6 sm:pt-16 lg:px-8">
        {content.problem ? (
          <section aria-labelledby="problem-heading">
            <h2 id="problem-heading" className={H2}>
              {content.problem.title}
            </h2>
            {content.problem.body.map((p) => (
              <p key={p} className={cn(BODY, 'mt-4 max-w-3xl text-lg')}>
                {p}
              </p>
            ))}
          </section>
        ) : null}

        {content.steps ? (
          <section aria-labelledby="how-heading">
            <h2 id="how-heading" className={H2}>
              {content.steps.title}
            </h2>
            <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {content.steps.items.map((step, i) => (
                <li
                  key={step.title}
                  className="bg-surface-raised ring-border flex gap-4 rounded-2xl p-5 ring-1"
                >
                  <span
                    className="bg-brand-700 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold text-white"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="text-ink block font-semibold">{step.title}</span>
                    <span className="text-ink-muted mt-1 block text-sm leading-relaxed">
                      {step.body}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {content.sections.map((section) => (
          <Section key={section.id} section={section} />
        ))}

        {content.personas.length ? (
          <section aria-labelledby="who-heading">
            <h2 id="who-heading" className={H2}>
              Who it&rsquo;s for
            </h2>
            <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {content.personas.map((p) => (
                <li key={p.key} className="flex gap-3">
                  <Users className="text-brand-700 mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    <span className="text-ink font-semibold">{PERSONA_LABELS[p.key]}:</span>{' '}
                    <span className="text-ink-muted">{p.role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section
          aria-labelledby="today-heading"
          className="bg-brand-50 ring-brand-600/20 rounded-3xl p-6 ring-1 sm:p-8"
        >
          <h2 id="today-heading" className={H2}>
            Can I use this today?
          </h2>
          {content.today.answer.map((p) => (
            <p key={p} className="text-ink mt-4 max-w-3xl leading-relaxed">
              {p}
            </p>
          ))}
          <h3 className="text-ink text-heading mt-8 font-semibold">Start today</h3>
          <LinkCards links={content.today.links} />
        </section>

        {content.siblings.length ? (
          <section aria-labelledby="related-heading">
            <h2 id="related-heading" className={H2}>
              Related pages
            </h2>
            <LinkCards links={content.siblings} />
          </section>
        ) : null}

        {content.faqs.length ? (
          <section aria-labelledby="faq-heading">
            <h2 id="faq-heading" className={H2}>
              Questions people ask
            </h2>
            <div className="divide-border border-border mt-6 divide-y border-y">
              {content.faqs.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary className="text-ink flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronRight
                      className="text-ink-muted h-4 w-4 shrink-0 transition group-open:rotate-90"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className={cn(BODY, 'mt-2 max-w-3xl')}>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {content.waitlist ? (
          <section
            aria-labelledby="locality-band-heading"
            className="border-border bg-surface-raised rounded-3xl border px-6 py-10 text-center sm:px-10"
          >
            <h2 id="locality-band-heading" className={H2}>
              {content.waitlist.title ?? `Bring ${content.waitlist.label} to your locality`}
            </h2>
            <p className={cn(BODY, 'mx-auto mt-3 max-w-2xl')}>
              {content.waitlist.body ??
                'We open each part of SevaPremi where people are already asking for it. Send us a message and we will tell you when it reaches you.'}
            </p>
            <div className="mt-6">
              <WaitlistLinks topic={content.waitlist.topic} label={content.waitlist.label} />
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
