import type { LinkGroup, LinkItem } from '@sasarjan/web-core';
import { WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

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

/** Footer links beside the logo, six at most. */
export const FOOTER_MAIN_LINKS: LinkItem[] = [
  { label: 'Problem Directory', href: '/problems' },
  { label: 'Crisis Helplines', href: '/crisis' },
  { label: 'Action Circles', href: '/action-circles' },
  { label: 'Join SevaPremi', href: '/join' },
];

/** Footer links under "More". One that is also beside the logo shows only there. */
export const FOOTER_GROUPS: LinkGroup[] = [
  {
    heading: 'Programs',
    links: [
      { label: 'Mission to Movement', href: '/mission-to-movement' },
      { label: 'Smart Human', href: '/smart-human' },
      { label: 'Smart Human · हिंदी', href: '/smart-manav' },
      { label: 'Smart Human · मराठी', href: '/smart-manoos' },
      { label: 'Smart Human · ગુજરાતી', href: '/smart-manas' },
      { label: 'Mobile Mukti Under 18', href: '/mobile-mukti-under18' },
    ],
  },
  {
    heading: 'Solve',
    links: [
      { label: 'Problem Directory', href: '/problems' },
      { label: 'Problem Categories', href: '/problem-categories' },
      { label: 'Tags', href: '/tags' },
      { label: 'Share an Idea', href: '/ideas' },
      { label: 'Solution Marketplace', href: '/solution-marketplace' },
      { label: 'Solution Blueprints', href: '/solution-blueprints' },
      { label: 'Solution Experts', href: '/solution-experts' },
      { label: 'Solution Innovators', href: '/solution-innovators' },
      { label: 'Subject Experts', href: '/experts' },
    ],
  },
  {
    heading: 'Community',
    links: [
      { label: 'Members', href: '/members' },
      { label: 'Organizations', href: '/organizations' },
      { label: 'Solvers', href: '/solvers' },
      { label: 'Localities', href: '/localities' },
      { label: 'Action Circles', href: '/action-circles' },
      { label: 'Local Circles', href: '/local-circles' },
      { label: 'Missions', href: '/missions' },
      { label: 'Impact Stories', href: '/stories' },
      { label: 'Impact', href: '/impact' },
      { label: 'Sahayog Bazaar', href: '/sahayog-bazaar' },
      { label: 'Crisis Helplines', href: '/crisis' },
    ],
  },
  {
    heading: 'Get involved',
    links: [
      { label: 'Join SevaPremi', href: '/join' },
      { label: 'Membership', href: '/membership' },
      { label: 'Be a SevaPremi', href: '/be-a-sevapremi' },
      { label: 'Saathi Fellowship', href: '/be-a-sevapremi-saathi' },
      { label: 'Become a SevaMentor', href: '/be-a-seva-mentor' },
      { label: 'Start a CoCreation Hub', href: '/cocreation-hub' },
      { label: 'Find your role', href: '/stakeholders' },
    ],
  },
  {
    heading: 'Discover',
    links: [
      { label: 'Explore SevaPremi', href: '/explore' },
      { label: 'Sneh Milan', href: '/sneh-milan' },
      { label: 'Samaj Vikas', href: '/samaj-vikas' },
      { label: 'Seva Yatra', href: '/seva-yatra' },
      { label: 'Charter', href: '/charter' },
      { label: '10-Person Pledge', href: '/pledge' },
    ],
  },
  {
    heading: 'About',
    links: [
      { label: 'About SevaPremi', href: '/about' },
      { label: 'Help Centre', href: '/help' },
      { label: 'SevaPremi WhatsApp community', href: WHATSAPP_COMMUNITY_URL },
    ],
  },
];
