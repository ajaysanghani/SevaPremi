import { useTranslations } from 'next-intl';
import { Mail, MessageCircle } from 'lucide-react';
import { buttonVariants } from '@sevapremi/ui';
import { CONTACT_EMAIL, waContactUrl } from '@/lib/constants';

/** Placeholder page. "Tell me when it opens" goes to WhatsApp or email — no forms, no backend. */
export function ComingSoon({
  titleKey,
  bodyKey,
  title,
  body,
  waitlistTopic,
}: {
  titleKey?: string;
  bodyKey?: string;
  /** Literal copy, used instead of the i18n keys. */
  title?: string;
  body?: string;
  waitlistTopic: string;
}) {
  const t = useTranslations();
  const heading = title ?? (titleKey ? t(titleKey) : '');
  const text = body ?? (bodyKey ? t(bodyKey) : '');
  const message = `Please tell me when ${heading} opens on SevaPremi.`;
  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <h1 className="text-3xl font-semibold sm:text-4xl">{heading}</h1>
      <p className="mt-4 text-[rgb(var(--muted-foreground))]">{text}</p>
      <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a
          href={waContactUrl(message)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: 'solid', tone: 'primary' })}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Tell me on WhatsApp
        </a>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Notify me: ${waitlistTopic}`)}`}
          className={buttonVariants({ variant: 'outline', tone: 'primary' })}
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          Email us
        </a>
      </div>
    </div>
  );
}
