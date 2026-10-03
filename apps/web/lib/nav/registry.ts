import { CONTACT_EMAIL, WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

/**
 * Icon keys map to a lucide-react icon in the component file. Keeping the
 * key here (rather than the icon itself) keeps this module serialisable.
 */
export type IconKey = 'home' | 'sparkles' | 'smartphone' | 'info';

export type NavEntry = {
  id: string;
  label: string;
  href: string;
  iconKey: IconKey;
};

/** Top bar — live pages only. */
export const NAV_TOP_BAR: NavEntry[] = [
  { id: 'smart-human', label: 'Smart Human', href: '/smart-human', iconKey: 'sparkles' },
  {
    id: 'kids-zero-mobile-phone',
    label: 'Zero Phone Kids',
    href: '/kids-zero-mobile-phone',
    iconKey: 'smartphone',
  },
  { id: 'about', label: 'About', href: '/about', iconKey: 'info' },
];

/** Mobile bottom-bar tabs — every tab is a plain link. */
export const BOTTOM_TABS: NavEntry[] = [
  { id: 'home', label: 'Home', href: '/', iconKey: 'home' },
  ...NAV_TOP_BAR,
];

export type FooterLink =
  | { kind: 'internal'; label: string; href: string }
  | { kind: 'external'; label: string; href: string }
  | { kind: 'mailto'; address: string };

export type FooterColumn = {
  id: string;
  title: string;
  links: FooterLink[];
};

export const FOOTER_GROUPS: FooterColumn[] = [
  {
    id: 'programs',
    title: 'Programs',
    links: [
      { kind: 'internal', label: 'Smart Human', href: '/smart-human' },
      { kind: 'internal', label: 'Smart Human · हिंदी', href: '/smart-manav' },
      { kind: 'internal', label: 'Smart Human · मराठी', href: '/smart-manoos' },
      { kind: 'internal', label: 'Smart Human · ગુજરાતી', href: '/smart-manas' },
      { kind: 'internal', label: 'Zero Phone Kids', href: '/kids-zero-mobile-phone' },
    ],
  },
  {
    id: 'get-involved',
    title: 'Get involved',
    links: [
      { kind: 'internal', label: 'Be a SevaPremi', href: '/be-a-sevapremi' },
      { kind: 'internal', label: 'Saathi Fellowship', href: '/be-a-sevapremi-saathi' },
      { kind: 'internal', label: 'Become a SevaMentor', href: '/be-a-seva-mentor' },
      { kind: 'internal', label: 'Start a CoCreation Hub', href: '/cocreation-hub' },
      { kind: 'internal', label: 'Find your role', href: '/stakeholders' },
    ],
  },
  {
    id: 'discover',
    title: 'Discover',
    links: [
      { kind: 'internal', label: 'Explore SevaPremi', href: '/explore' },
      { kind: 'internal', label: 'Sneh Milan', href: '/sneh-milan' },
      { kind: 'internal', label: 'Samaj Vikas', href: '/samaj-vikas' },
      { kind: 'internal', label: 'Seva Yatra', href: '/seva-yatra' },
      { kind: 'internal', label: 'Charter', href: '/charter' },
      { kind: 'internal', label: '10-Person Pledge', href: '/pledge' },
    ],
  },
  {
    id: 'about',
    title: 'About',
    links: [
      { kind: 'internal', label: 'About SevaPremi', href: '/about' },
      { kind: 'external', label: 'WhatsApp community', href: WHATSAPP_COMMUNITY_URL },
      { kind: 'mailto', address: CONTACT_EMAIL },
    ],
  },
  {
    id: 'legal',
    title: 'Legal',
    links: [
      { kind: 'internal', label: 'Privacy', href: '/privacy' },
      { kind: 'internal', label: 'Terms', href: '/terms' },
    ],
  },
];
