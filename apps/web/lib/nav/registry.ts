import { CONTACT_EMAIL, WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

/**
 * Icon keys map to a lucide-react icon in the component file. Keeping the
 * key here (rather than the icon itself) keeps this module serialisable.
 */
export type IconKey = 'home' | 'flag' | 'sparkles' | 'smartphone' | 'compass' | 'info';

export type NavEntry = {
  id: string;
  label: string;
  href: string;
  iconKey: IconKey;
};

/** Top bar — live pages only. */
export const NAV_TOP_BAR: NavEntry[] = [
  {
    id: 'mission-to-movement',
    label: 'Mission to Movement',
    href: '/mission-to-movement',
    iconKey: 'flag',
  },
  { id: 'smart-human', label: 'Smart Human', href: '/smart-human', iconKey: 'sparkles' },
  {
    id: 'mobile-mukti-under18',
    label: 'Mobile Mukti',
    href: '/mobile-mukti-under18',
    iconKey: 'smartphone',
  },
  { id: 'explore', label: 'Explore', href: '/explore', iconKey: 'compass' },
  { id: 'about', label: 'About', href: '/about', iconKey: 'info' },
];

/** The header's call to action, beside the nav. */
export const NAV_JOIN = { label: 'Join', href: '/join' } as const;

/**
 * Mobile bottom-bar tabs — every tab is a plain link. Mission to Movement stays in the top
 * strip only: a sixth tab would not fit its label at 360px.
 */
export const BOTTOM_TABS: NavEntry[] = [
  { id: 'home', label: 'Home', href: '/', iconKey: 'home' },
  ...NAV_TOP_BAR.filter((entry) => entry.id !== 'mission-to-movement'),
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
      { kind: 'internal', label: 'Mission to Movement', href: '/mission-to-movement' },
      { kind: 'internal', label: 'Smart Human', href: '/smart-human' },
      { kind: 'internal', label: 'Smart Human · हिंदी', href: '/smart-manav' },
      { kind: 'internal', label: 'Smart Human · मराठी', href: '/smart-manoos' },
      { kind: 'internal', label: 'Smart Human · ગુજરાતી', href: '/smart-manas' },
      { kind: 'internal', label: 'Mobile Mukti Under 18', href: '/mobile-mukti-under18' },
    ],
  },
  {
    id: 'solve',
    title: 'Solve',
    links: [
      { kind: 'internal', label: 'Problem Directory', href: '/problems' },
      { kind: 'internal', label: 'Problem Categories', href: '/problem-categories' },
      { kind: 'internal', label: 'Tags', href: '/tags' },
      { kind: 'internal', label: 'Share an Idea', href: '/ideas' },
      { kind: 'internal', label: 'Solution Marketplace', href: '/solution-marketplace' },
      { kind: 'internal', label: 'Solution Blueprints', href: '/solution-blueprints' },
      { kind: 'internal', label: 'Solution Experts', href: '/solution-experts' },
      { kind: 'internal', label: 'Solution Innovators', href: '/solution-innovators' },
      { kind: 'internal', label: 'Subject Experts', href: '/experts' },
    ],
  },
  {
    id: 'community',
    title: 'Community',
    links: [
      { kind: 'internal', label: 'Members', href: '/members' },
      { kind: 'internal', label: 'Organizations', href: '/organizations' },
      { kind: 'internal', label: 'Solvers', href: '/solvers' },
      { kind: 'internal', label: 'Localities', href: '/localities' },
      { kind: 'internal', label: 'Action Circles', href: '/action-circles' },
      { kind: 'internal', label: 'Local Circles', href: '/local-circles' },
      { kind: 'internal', label: 'Missions', href: '/missions' },
      { kind: 'internal', label: 'Impact Stories', href: '/stories' },
      { kind: 'internal', label: 'Impact', href: '/impact' },
      { kind: 'internal', label: 'Sahayog Bazaar', href: '/sahayog-bazaar' },
      { kind: 'internal', label: 'Crisis Helplines', href: '/crisis' },
    ],
  },
  {
    id: 'get-involved',
    title: 'Get involved',
    links: [
      { kind: 'internal', label: 'Join SevaPremi', href: '/join' },
      { kind: 'internal', label: 'Membership', href: '/membership' },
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
      { kind: 'internal', label: 'Help Centre', href: '/help' },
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
