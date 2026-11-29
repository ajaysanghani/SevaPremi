import 'server-only';
import { defineSiteConfig } from '@sasarjan/web-core/config';
import { CONTACT_EMAIL } from '@/lib/constants';

/** Shared SaSarjan ecosystem footer band and /ecosystem page. Server only: the config module bundles zod. */
export const site = defineSiteConfig({
  siteId: 'sevapremi',
  footer: {
    policyLinks: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
    contactEmail: CONTACT_EMAIL,
  },
  introduction: {
    ctas: [
      { label: 'Explore SevaPremi', href: '/explore', variant: 'primary' },
      { label: 'Find your role', href: '/stakeholders', variant: 'secondary' },
    ],
  },
});
