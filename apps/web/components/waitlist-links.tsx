import { Mail, MessageCircle } from 'lucide-react';
import { buttonVariants } from '@sevapremi/ui';
import { CONTACT_EMAIL, waContactUrl } from '@/lib/constants';

/** "Tell me when it opens" via WhatsApp or email — no forms, no backend. */
export function WaitlistLinks({ topic, label }: { topic: string; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
      <a
        href={waContactUrl(`Please tell me when ${label} opens on SevaPremi.`)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ variant: 'solid', tone: 'primary' })}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        Tell me on WhatsApp
      </a>
      <a
        href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Notify me: ${topic}`)}`}
        className={buttonVariants({ variant: 'outline', tone: 'primary' })}
      >
        <Mail className="h-4 w-4" aria-hidden="true" />
        Email us
      </a>
    </div>
  );
}
