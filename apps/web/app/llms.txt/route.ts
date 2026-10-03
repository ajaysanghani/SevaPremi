import { CONTACT_EMAIL } from '@/lib/constants';
import { LIVE_PAGES } from '@/lib/routes';
import { SITE_URL } from '@/lib/seo/canonical';

// llms.txt (https://llmstxt.org) — a curated, plain-text site map for AI
// crawlers and answer engines. Lists exactly the indexed live pages.
export const dynamic = 'force-static';

const links = LIVE_PAGES.filter((p) => p.indexed)
  .map((p) => `- [${p.title}](${SITE_URL}${p.path === '/' ? '' : p.path}): ${p.description}`)
  .join('\n');

const body = `# SevaPremi

> SevaPremi is an Indian community problem-solving movement. Its first programmes take on the phone: Smart Human, a free talk for adults (English, Hindi, Marathi, Gujarati), and Zero Mobile Phone for Kids, a campaign for parents, schools and communities.

## Pages
${links}

Contact: ${CONTACT_EMAIL} · WhatsApp +91 98200 20753
`;

export function GET() {
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
