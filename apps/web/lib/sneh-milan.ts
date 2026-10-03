/** Sneh Milan circle formats — from the circle_formats seed (unit "sevamilan"). */
export type SnehMilanFormat = {
  slug: string;
  name: string;
  /** Key into the lucide map in sneh-milan/_components/format-icon.tsx. */
  icon: string;
  tagline: string;
  description: string;
};

export const SNEH_MILAN_FORMATS: SnehMilanFormat[] = [
  {
    slug: 'reading-circle',
    name: 'Reading Circle',
    icon: 'book-open',
    tagline: 'A book a month, shared over chai',
    description:
      'Neighbours pick a book, read at their own pace, and meet to talk it over. Fiction, ideas, local history — all welcome.',
  },
  {
    slug: 'movie-circle',
    name: 'Movie Circle',
    icon: 'clapperboard',
    tagline: 'Community screenings + a conversation after',
    description:
      'World cinema, indie shorts and documentaries screened together, with a discussion over chai afterwards.',
  },
  {
    slug: 'potluck',
    name: 'Potluck',
    icon: 'utensils',
    tagline: 'One table, many kitchens',
    description:
      'Bring a dish, meet the street, and no one cooks alone on a Sunday. A shared meal that turns neighbours into friends.',
  },
  {
    slug: 'ridesharing',
    name: 'Ridesharing',
    icon: 'car',
    tagline: 'Pool the school run and the commute',
    description:
      'Verified neighbours pool school runs and office commutes — fewer cars, lower bills, friendlier mornings.',
  },
  {
    slug: 'safe-sharing',
    name: 'Safe Sharing',
    icon: 'package',
    tagline: 'Lend, borrow, pass it on',
    description:
      'A trusted space to lend, borrow and pass on tools, gear and baby things instead of buying new.',
  },
  {
    slug: 'board-game',
    name: 'Board Game Circle',
    icon: 'dices',
    tagline: 'Carrom, chess, Catan and cards',
    description:
      'Evenings of board games and cards. Bring a game, learn a game, stay off the screen.',
  },
  {
    slug: 'open-mic',
    name: 'Open Mic',
    icon: 'mic',
    tagline: 'A warm, low-stakes stage',
    description:
      'Poetry, stand-up, acoustic sets and first drafts. A friendly stage for anyone with something to share.',
  },
  {
    slug: 'travel-together',
    name: 'Travel Together',
    icon: 'map',
    tagline: 'Vetted neighbours, shared journeys',
    description:
      'Plan weekend trips and longer journeys with vetted neighbours — split costs, share driving, travel safer.',
  },
];

export const snehMilanFormatBySlug = (slug: string) =>
  SNEH_MILAN_FORMATS.find((f) => f.slug === slug);
