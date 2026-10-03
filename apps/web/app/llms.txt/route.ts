import { CONTACT_EMAIL } from '@/lib/constants';

// llms.txt (https://llmstxt.org) — a curated, plain-text site map for AI
// crawlers and answer engines. Lives at the root (the middleware matcher
// already excludes dotted paths from locale rewriting). Default locale is
// unprefixed, so these are the canonical URLs.
const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export const dynamic = 'force-static';

const body = `# SevaPremi

> SevaPremi is an Indian community problem-solving platform: residents report local problems, solutions become expert-verified Solution Blueprints, Action Circles execute them on the ground, and outcomes are measured and shared as success stories — co-create once, replicate anywhere.

Key facts:
- Flow: Problem -> Ideas -> Solution Blueprint (expert-verified) -> Action Circle (up to 3 leaders + sub-projects) -> Stakeholders invited -> Progress tracked -> Impact measured -> Success or failure story.
- Who takes part: citizens & change leaders, innovators & experts, SevaSaathi fellows & mentors, NGOs / government / corporates, donors / NRIs / collaborators.
- SevaPremi does not hold donated funds; donors give directly to NGOs.
- Content is English (en-IN) for now.

## Solve
- [Problems](${baseUrl}/problems): live local problems reported by residents
- [Solution Marketplace](${baseUrl}/solution-marketplace): verified blueprints, experts and innovators in one place
- [Solution Blueprints](${baseUrl}/solution-blueprints): step-by-step playbooks communities can adopt
- [Action Circles](${baseUrl}/action-circles): small teams executing solutions locally
- [Missions](${baseUrl}/missions): larger mission projects
- [Stories](${baseUrl}/stories): measured outcomes — success and failure stories

## People
- [Members](${baseUrl}/members): the SevaPremi community
- [Solvers](${baseUrl}/solvers): people actively solving near you
- [Solution Experts](${baseUrl}/solution-experts): verified domain experts who screen blueprints
- [Solution Innovators](${baseUrl}/solution-innovators): the people who author blueprints

## Join
- [Be a SevaPremi](${baseUrl}/be-a-sevapremi): why and how to join
- [SevaSaathi Fellowship](${baseUrl}/saathi): full-time grassroots fellowship
- [Be a Seva Mentor](${baseUrl}/be-a-seva-mentor): mentor solvers and fellows
- [CoCreation Hub](${baseUrl}/cocreation-hub): start a hub in your college, corporate or community
- [Stakeholders](${baseUrl}/stakeholders): how NGOs, government, corporates, donors and others plug in

## Places
- [Localities](${baseUrl}/localities): problems and activity by locality
- [Sneh Milan Events](${baseUrl}/sneh-milan): meetups and events

## Policies & help
- [Help Center](${baseUrl}/help)
- [Charter](${baseUrl}/charter)
- [Privacy](${baseUrl}/privacy)
- [Terms](${baseUrl}/terms)

Contact: ${CONTACT_EMAIL}
`;

export function GET() {
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
