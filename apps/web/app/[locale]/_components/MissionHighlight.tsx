import { buttonVariants } from '@sevapremi/ui';
import { Crowd } from '@/components/crowd';
import { TrackedHomeLink } from './TrackedHomeLink';

/** Homepage invitation to /mission-to-movement. */
export function MissionHighlight({ locale }: { locale: string }) {
  return (
    <section
      aria-labelledby="mission-highlight-heading"
      className="bg-sevapremi-indigoDeep overflow-hidden text-white"
    >
      <div className="mx-auto grid max-w-6xl items-end gap-8 px-4 pt-12 sm:px-6 sm:pt-14 lg:grid-cols-2 lg:px-8">
        <div className="lg:pb-14">
          <h2
            id="mission-highlight-heading"
            className="font-display text-display sm:text-display-lg text-balance font-bold tracking-tight"
          >
            Mission to Movement
          </h2>
          <p className="font-display text-saffron-200 mt-3 text-balance text-xl leading-snug sm:text-2xl">
            Have an idea you cannot let go of? Turn it into a mission that brings people together.
          </p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85">
            Seven questions to think through, four stages to grow by, and a place to tell us what
            you want to create. No team, funding or plan needed to begin.
          </p>
          <TrackedHomeLink
            href="/mission-to-movement"
            event="home_mission_highlight_click"
            ctaId="mission-to-movement"
            locale={locale}
            extra={{ section: 'mission_highlight' }}
            className={buttonVariants({
              size: 'lg',
              className:
                'bg-saffron-300 text-sevapremi-indigoDeep hover:bg-saffron-200 mt-7 focus-visible:outline-white',
            })}
          >
            Start Articulating Your Mission
          </TrackedHomeLink>
        </div>
        <Crowd counts={[1, 1, 1, 2, 2, 3, 4, 5, 6]} className="w-full" />
      </div>
    </section>
  );
}
