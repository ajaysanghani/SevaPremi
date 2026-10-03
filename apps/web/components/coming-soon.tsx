import { useTranslations } from 'next-intl';
import { Mail, MessageCircle } from 'lucide-react';
import { buttonVariants } from '@sevapremi/ui';
import { CONTACT_EMAIL, waContactUrl } from '@/lib/constants';

/** Placeholder page. "Tell me when it opens" goes to WhatsApp or email — no forms, no backend. */
export function ComingSoon({
  titleKey,
  bodyKey,
  waitlistTopic,
}: {
  titleKey: string;
  bodyKey: string;
  waitlistTopic: string;
}) {
  const t = useTranslations();
  const message = `Please tell me when ${t(titleKey)} opens on SevaPremi.`;
  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <h1 className="text-3xl font-semibold sm:text-4xl">{t(titleKey)}</h1>
      <p className="mt-4 text-[rgb(var(--muted-foreground))]">{t(bodyKey)}</p>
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
