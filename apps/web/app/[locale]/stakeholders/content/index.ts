import type { StakeholderPage } from './_schema';
import ngo from './ngo';
import donor from './donor';
import csr from './csr';
import volunteer from './volunteer';
import expert from './expert';
import government from './government';
import leader from './leader';
import college from './college';
import student from './student';
import mentor from './mentor';
import saathi from './saathi';
import rwa from './rwa';
import business from './business';
import ecomerchant from './ecomerchant';
import media from './media';
import investor from './investor';
import diaspora from './diaspora';

// Order here = display order on the /s index grid and in the sitemap.
// To add a stakeholder: drop in ./<slug>.ts and add it to this list — the
// route, sitemap entry and index card all pick it up automatically.
export const STAKEHOLDERS: StakeholderPage[] = [
  ngo,
  donor,
  csr,
  volunteer,
  expert,
  government,
  leader,
  college,
  student,
  mentor,
  saathi,
  rwa,
  business,
  ecomerchant,
  media,
  investor,
  diaspora,
];

export const STAKEHOLDER_SLUGS: string[] = STAKEHOLDERS.map((s) => s.slug);

const BY_SLUG = new Map(STAKEHOLDERS.map((s) => [s.slug, s] as const));

export function getStakeholder(slug: string): StakeholderPage | undefined {
  return BY_SLUG.get(slug);
}

export type { StakeholderPage } from './_schema';
