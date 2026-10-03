import { useTranslations } from 'next-intl';
import { WaitlistForm } from './waitlist-form';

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
  return (
    <div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <h1 className="text-3xl font-semibold sm:text-4xl">{t(titleKey)}</h1>
      <p className="mt-4 text-[rgb(var(--muted-foreground))]">{t(bodyKey)}</p>
      <div className="mt-10">
        <WaitlistForm topic={waitlistTopic} />
      </div>
    </div>
  );
}
