import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Mail, MessageCircle } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { buttonVariants } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { CONTACT_EMAIL, WHATSAPP_CONTACT_DISPLAY, WHATSAPP_CONTACT_URL } from '@/lib/constants';
import { SITE_URL, alternatesFor, canonicalUrl } from '@/lib/seo/canonical';
import { DEFAULT_OG_IMAGE } from '@/lib/seo/page';
import { jsonLdHtml } from '@/components/json-ld';

export const personas = PERSONA_KEYS;

const TITLE = 'About SevaPremi';
const DESCRIPTION =
  'SevaPremi is a hyperlocal problem-solving movement for India — connecting the person with a problem, the person with a skill, the funder, the expert and the government scheme that already exists.';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: alternatesFor(locale, '/about'),
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      url: canonicalUrl(locale, '/about'),
      type: 'website',
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: TITLE,
    description: DESCRIPTION,
    url: canonicalUrl(locale, '/about'),
    inLanguage: 'en-IN',
    about: { '@id': `${SITE_URL}/#organization` },
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />
      <p className="text-brand-700 text-xs font-semibold uppercase tracking-[0.14em]">About</p>
      <h1 className="font-display text-ink mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        {TITLE}
      </h1>

      <div className="text-ink mt-6 space-y-4 text-base leading-relaxed">
        <p>
          India does not lack problems and it does not lack people willing to help. What it lacks
          is the connective tissue — a single place where the person with a problem, the person
          with a skill, the person with money, the domain expert, and the government scheme that
          already exists can find each other, agree on what to do, and actually do it.
        </p>
        <p>
          Today that tissue is fragmented across WhatsApp groups, NGO websites, CSR portals, RWA
          mailing lists, crowdfunding sites, and government data that no citizen ever sees. The
          result: solvable problems stay unsolved because solving them takes more coordination
          effort than the solution itself. SevaPremi exists to remove that coordination tax.
        </p>
        <h2 className="font-display text-ink pt-4 text-xl font-bold">Where we are starting</h2>
        <p>
          Our first programmes take on a problem in every home: the phone. Smart Human is a free
          talk for adults, in English, Hindi, Marathi and Gujarati. Mobile Mukti Under 18
          helps parents, schools and communities keep young children phone-free — together.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/smart-human"
          className={buttonVariants({ variant: 'solid', tone: 'primary' })}
        >
          Smart Human
        </Link>
        <Link
          href="/mobile-mukti-under18"
          className={buttonVariants({ variant: 'outline', tone: 'primary' })}
        >
          Mobile Mukti Under 18
        </Link>
      </div>

      <h2 className="font-display text-ink mt-12 text-xl font-bold">Talk to us</h2>
      <ul className="mt-4 space-y-3" role="list">
        <li>
          <a
            href={WHATSAPP_CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-700 inline-flex min-h-[44px] items-center gap-2 font-semibold underline-offset-4 hover:underline"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            WhatsApp {WHATSAPP_CONTACT_DISPLAY}
          </a>
        </li>
        <li>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-brand-700 inline-flex min-h-[44px] items-center gap-2 font-semibold underline-offset-4 hover:underline"
          >
            <Mail className="h-5 w-5" aria-hidden="true" />
            {CONTACT_EMAIL}
          </a>
        </li>
      </ul>
    </article>
  );
}
