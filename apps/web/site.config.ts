import 'server-only';
import { defineSiteConfig } from '@sasarjan/web-core/config';
import { CONTACT_EMAIL } from '@/lib/constants';
import { FOOTER_GROUPS, FOOTER_MAIN_LINKS } from '@/lib/nav/registry';

/**
 * Shared SaSarjan footer and /ecosystem page. Server only: the config module bundles zod.
 *
 * Where to change SevaPremi's own footer content:
 * - links: FOOTER_MAIN_LINKS and FOOTER_GROUPS in lib/nav/registry.ts
 * - the line under the logo, privacy and terms: here
 * - the WhatsApp invite's line: here, as `labels: { communityText: '…' }` (until then the family's line)
 * - slogan in the last line: `footer.openSource` in packages/i18n/messages/en.json
 * - "Join the movement": components/footer-join-strip.tsx; its number and the email: lib/constants.ts
 * The design, family logos, Bharat SaSarjan banner and WhatsApp link come from web-core.
 */
export const site = defineSiteConfig({
  siteId: 'sevapremi',
  footer: {
    mainLinks: FOOTER_MAIN_LINKS,
    siteLinks: FOOTER_GROUPS,
    policyLinks: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
    contactEmail: CONTACT_EMAIL,
  },
  // The line under this site's logo in the footer. The other six taglines come from web-core.
  ecosystem: {
    overrides: { sevapremi: { tagline: 'solve local problems' } },
  },
  introduction: {
    ctas: [
      { label: 'Explore SevaPremi', href: '/explore', variant: 'primary' },
      { label: 'Find your role', href: '/stakeholders', variant: 'secondary' },
    ],
  },
});
