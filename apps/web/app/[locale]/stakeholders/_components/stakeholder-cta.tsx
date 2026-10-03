import { ArrowRight, Mail, MessageCircle } from 'lucide-react';
import { ShareBar, buttonVariants, cn } from '@sevapremi/ui';
import { CONTACT_EMAIL, WHATSAPP_COMMUNITY_URL, waContactUrl } from '@/lib/constants';
import type { StakeholderPage } from '../content/_schema';
import { ACCENT_TEXT } from './accent';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';

export function StakeholderCta({ data }: { data: StakeholderPage }) {
  const shareUrl = `${BASE_URL}/stakeholders/${data.slug}`;
  return (
    <section
      aria-labelledby="cta-heading"
      className="bg-surface-sunken ring-border rounded-3xl px-6 py-10 ring-1 sm:px-10 sm:py-12"
    >
      <p
        className={cn('text-meta font-semibold uppercase tracking-wider', ACCENT_TEXT[data.accent])}
      >
        Let&rsquo;s talk
      </p>
      <h2
        id="cta-heading"
        className="font-display text-ink mt-2 max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl"
      >
        Ready to get started &mdash; or want to talk it through?
      </h2>
      <p className="text-ink-muted mt-3 max-w-2xl">
        Send us a WhatsApp &mdash; your message comes pre-filled, so we know exactly how to help. Or
        join the community and meet others doing the work.
      </p>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <a
          href={waContactUrl(data.whatsappMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: 'solid', tone: 'success', size: 'lg' })}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Message us on WhatsApp
        </a>
        <a
          href={WHATSAPP_COMMUNITY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: 'solid', tone: 'saffron', size: 'lg' })}
        >
          Join our WhatsApp Community
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className={buttonVariants({ variant: 'outline', tone: 'indigo', size: 'lg' })}
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          {CONTACT_EMAIL}
        </a>
      </div>

      <div className="border-border mt-8 border-t pt-6">
        <p className="text-ink-muted text-meta mb-3">Pass it on</p>
        <ShareBar url={shareUrl} title={`SevaPremi — ${data.eyebrow}`} />
      </div>
    </section>
  );
}
