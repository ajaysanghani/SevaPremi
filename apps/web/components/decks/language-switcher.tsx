import { Languages } from 'lucide-react';
import { cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { PAGE_LANGUAGE_META, groupPages, pageLanguageGroupFor } from '@/lib/page-language';
import type { LanguageSwitchCopy } from '@/lib/decks/schema';

const ITEM =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-4 text-sm font-semibold ring-1';

type LanguageSwitcherProps = {
  /** The current page's un-prefixed path — must be registered in lib/page-language.ts. */
  path: string;
  copy: LanguageSwitchCopy;
  className?: string;
};

/**
 * Every language of the current page's group, each named in its own script.
 * The current language is marked, not linked. Server Component; the links come
 * from lib/page-language.ts so a new language needs no change here.
 */
export function LanguageSwitcher({ path, copy, className }: LanguageSwitcherProps) {
  const group = pageLanguageGroupFor(path);
  if (!group) throw new Error(`${path} is not registered in lib/page-language.ts`);

  return (
    <nav aria-label={copy.label} className={cn('flex flex-wrap items-center gap-2', className)}>
      <Languages className="text-ink-muted h-5 w-5 shrink-0" aria-hidden="true" />
      <ul className="flex flex-wrap gap-2">
        {groupPages(group).map(({ lang, path: href }) => {
          const name = PAGE_LANGUAGE_META[lang].nativeName;
          return (
            <li key={lang} lang={lang}>
              {href === path ? (
                <span
                  aria-current="page"
                  className={cn(
                    ITEM,
                    'bg-sevapremi-indigoDeep ring-sevapremi-indigoDeep text-white',
                  )}
                >
                  {name}
                </span>
              ) : (
                <Link
                  href={href}
                  hrefLang={lang}
                  className={cn(
                    ITEM,
                    'bg-surface-raised text-sevapremi-indigoDeep ring-sevapremi-indigoDeep/40 hover:bg-sevapremi-indigoDeep/5 focus-visible:outline-ring focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
                  )}
                >
                  {name}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
