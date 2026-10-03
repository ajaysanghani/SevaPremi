/**
 * Seed 15 help articles for P1 / P1.5 terms.
 * Idempotent: INSERT ... ON CONFLICT (slug, locale) refreshes article content.
 * Run with: pnpm --filter @sevapremi/db seed:help-articles
 *           SEED_LIVE=1 pnpm --filter @sevapremi/db seed:help-articles:live
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'help-articles-v15';

interface HelpArticle {
  slug: string;
  locale: string;
  title: string;
  summary_md: string;
  body_md: string;
  persona_tags: string[];
  related_slugs: string[];
  video_url: string | null;
  published_at: string;
}

const publishedAt = new Date().toISOString();

const ARTICLES: HelpArticle[] = [
  {
    slug: 'start-citizen',
    locale: 'en',
    title: 'Start as a Concerned Citizen',
    summary_md:
      'A short guide to using SevaPremi as a Concerned Citizen: report or verify Problems near you, react carefully, and follow how the work moves forward.',
    body_md: `## What this persona does on SevaPremi

A **Concerned Citizen** is the most common way to use SevaPremi. You see something in your neighbourhood that needs to change, you want it noticed, and you want it tracked until it improves. Citizens do not have to lead missions, fund work, or hold an authority badge. The platform is designed so that everyday observation is enough to help.

## What you will see

Once you set a primary Locality, your home feed prioritises Problems, Stakeholders, and (later) Mission Circles in that area. Each Problem shows community signals such as Like, Verify, Save, Share, and Flag. Localities give you context, Categories and Tags help navigation, and the Stakeholder section shows who can act. As the platform grows, you will also see Solution Blueprints, Stories, and Action Circles relevant to your area.

## What to try first

1. Pick your primary Locality so the feed becomes useful.
2. Browse a few Problems near you, read summaries and evidence.
3. Use Like to surface concern, Verify when you can confirm a Problem in person, Save for follow-up, and Share to bring trusted neighbours in.
4. Use Flag privately if something looks unsafe, false, or exposes personal information.
5. If you spot a missing Problem, report it with location, category, and a clear description.

## Related terms

- [What is a Problem?](/help/problem)
- [What does Verify mean?](/help/verify)
- [What does Flag mean?](/help/flag)`,
    persona_tags: ['citizen'],
    related_slugs: ['problem', 'verify', 'flag', 'locality'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-activist',
    locale: 'en',
    title: 'Start as an Activist or Volunteer',
    summary_md:
      'A short guide to joining existing efforts on SevaPremi: find Mission Circles or subprojects that need hands-on help, contribute time and skills, and stay accountable to outcomes.',
    body_md: `## What this persona does on SevaPremi

An **Activist or Volunteer** wants to contribute hands-on time to civic work that already has structure. You may not want to lead a mission yet, but you are willing to show up, do the work, and help things move. SevaPremi connects you to organised efforts so your contribution is visible, useful, and credited.

## What you will see

When Mission Circles ship, the missions surface will list active circles and their subprojects (Research, Funding, Events, Promotion, Outreach, Advocacy, Monitoring). Until then, you will see the Problems and Stakeholders that anchor future missions. You will also see updates from people you Save or follow, and recommendations from the Matching Engine based on your locality and interests.

## What to try first

1. Pick your locality and one or two Categories you care about.
2. Verify and Save a few Problems so the platform learns your interests.
3. Read a Solution Blueprint in your domain, even before missions exist, so you understand what good execution looks like.
4. Connect with a Stakeholder page if you already volunteer with that organisation.
5. When missions launch, look for subprojects that match your skills and time, and join one circle at a time so you can finish what you start.

## Related terms

- [Who is a Stakeholder?](/help/stakeholder)
- [What is a Solution Blueprint?](/help/solution)
- [What is an Idea?](/help/idea)`,
    persona_tags: ['activist'],
    related_slugs: ['stakeholder', 'solution', 'idea', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-connector',
    locale: 'en',
    title: 'Start as a Connector or Mobiliser',
    summary_md:
      'A short guide for Connectors: rally residents and networks behind the right Problems, share with attribution, and bring Stakeholders to the table.',
    body_md: `## What this persona does on SevaPremi

A **Connector or Mobiliser** moves attention. You know who to call, which WhatsApp group to post in, and which institution to write to. Connectors do not always own a fix, but they make sure the right people see the work and that civic energy converges instead of scattering across channels.

## What you will see

Connectors get the most value from Localities, Stakeholder pages, and the Share signals. The platform records reach so your outreach work is visible, not invisible. As Mission Circles and Action Circles ship, Connectors will be central to inviting residents and bringing institutional Stakeholders into specific subprojects.

## What to try first

1. Pick the localities where you have real networks.
2. Identify 3-5 Problems that need attention from a wider audience and Save them.
3. Use Share to send those Problems to the right groups; the ref code helps the platform attribute reach.
4. Tag or surface relevant Stakeholders if they are missing on a Problem.
5. Coordinate with at least one Changeleader or Activist who can pick up the work after attention arrives.

## Related terms

- [What does Share do?](/help/share)
- [What is a Locality?](/help/locality)
- [Who is a Stakeholder?](/help/stakeholder)`,
    persona_tags: ['connector'],
    related_slugs: ['share', 'locality', 'stakeholder', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-changeleader',
    locale: 'en',
    title: 'Start as a Changeleader',
    summary_md:
      'A short guide for Changeleaders: study Solution Blueprints, form a Mission Circle with up to two co-leaders, and turn verified plans into real execution.',
    body_md: `## What this persona does on SevaPremi

A **Changeleader** takes responsibility for execution. You are willing to convene people, run a Mission Circle, work with Stakeholders, and report progress and outcomes. Changeleaders are the engine of SevaPremi's resolution layer; without them, Problems and Blueprints stay theoretical.

## What you will see

Changeleaders use Blueprints, Stakeholders, milestones, and (later) circle dashboards. You will see a richer view of each Problem: its evidence, its endorsements, and its eligible Solution Blueprints. Once Mission Circles ship, you will create circles, invite up to two co-leaders, plan subprojects, and publish progress and impact.

## What to try first

1. Pick one or two domains and localities you can realistically lead in.
2. Read several Solution Blueprints in those domains to understand the work shape.
3. Build trust with relevant Stakeholders before you launch a mission; a good circle starts with at least one institutional ally.
4. When circles ship, anchor one circle to one Blueprint and one Locality, with up to two Changeleaders besides yourself.
5. Plan only the subprojects you can staff, and finish a small mission before stretching scope.

## Related terms

- [What is a Solution Blueprint?](/help/solution)
- [Who is a Stakeholder?](/help/stakeholder)
- [What is a Problem?](/help/problem)`,
    persona_tags: ['changeleader'],
    related_slugs: ['solution', 'stakeholder', 'problem', 'idea'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-expert',
    locale: 'en',
    title: 'Start as a Domain Expert',
    summary_md:
      'A short guide for Domain Experts: validate Problems with evidence, review and author Solution Blueprints, and add weight to civic work in your field.',
    body_md: `## What this persona does on SevaPremi

A **Domain Expert** brings credentialed judgment. Doctors, lawyers, engineers, teachers, journalists, public health specialists, urban planners, and other professionals can validate evidence, screen Solution Blueprints for safety, and turn lived expertise into reusable plans. Experts give civic work an evidence backbone that pure community signals cannot provide.

## What you will see

Experts will increasingly see surfaces tied to their Authority Badge: validation queues, Blueprint review, endorsement weight, and category-specific feeds. Until those land, experts can use the public surfaces to read Problems in their domain and observe how community signals stack up.

## What to try first

1. Add your Authority Badge once that flow opens, with verifiable credentials and scope.
2. Pick a Category you can speak to confidently and Save 5-10 Problems in that area.
3. Read existing Solution Blueprints and note where domain methods are missing or wrong.
4. When validation surfaces ship, validate evidence with care; an expert validation carries weight in the Trust Engine.
5. Author or co-author at least one Solution Blueprint so your knowledge becomes reusable.

## Related terms

- [What does Verify mean?](/help/verify)
- [What is a Solution Blueprint?](/help/solution)
- [What is a Category?](/help/category)`,
    persona_tags: ['expert'],
    related_slugs: ['verify', 'solution', 'category', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-stakeholder-rep',
    locale: 'en',
    title: 'Start as a Stakeholder Representative',
    summary_md:
      'A short guide for someone responding on behalf of an NGO, government body, panchayat, RWA, school, or hospital: claim your Stakeholder page and respond to tagged Problems.',
    body_md: `## What this persona does on SevaPremi

A **Stakeholder Representative** speaks for an organisation. You may be a sarpanch, a ward officer, an RWA secretary, an NGO programme manager, a school principal, or a hospital administrator. Representatives keep the public record accurate, respond to tagged Problems, and bring institutional capacity to missions.

## What you will see

Stakeholders see their organisation page, the Problems where they are tagged, and (later) invitations to Mission Circle subprojects that need their support. Representatives also see the evidence and endorsements community members have added, which helps prioritise institutional response.

## What to try first

1. Find or create your organisation's Stakeholder page; provide accurate scope, jurisdiction, and contact paths.
2. Wait for editorial verification of the claim so the public knows the page is authoritative.
3. Browse Problems where your organisation is tagged. Acknowledge what is in scope, escalate what is not, and add evidence or status notes.
4. Invite one or two trusted Changeleaders in your area into early conversations; warm relationships beat surprise invitations.
5. When missions ship, accept invitations to subprojects only when you can resource them; declining cleanly is better than over-promising.

## Related terms

- [Who is a Stakeholder?](/help/stakeholder)
- [Who is Editorial?](/help/editorial)
- [What is a Locality?](/help/locality)`,
    persona_tags: ['stakeholder'],
    related_slugs: ['stakeholder', 'editorial', 'locality', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-donor',
    locale: 'en',
    title: 'Start as a Donor, Funder, or CSR Head',
    summary_md:
      'A short guide for Donors: shortlist credible missions, fund directly through the receiving NGO, and track impact via donation referrals - SevaPremi never holds your funds.',
    body_md: `## What this persona does on SevaPremi

A **Donor, Funder, or CSR Head** moves money toward verified civic work. SevaPremi is a discovery and trust layer; it does not custody donated funds. Donors browse Problems, Blueprints, and Mission Circles, identify credible work, and fund the receiving NGO directly. The platform records the referral so impact and reach can be tracked publicly.

## What you will see

Donors will see verified missions, evidence trails, expert endorsements, projected impact metrics, and donation referral records. You will also see filters for Locality, Category, and CSR thematic priorities, which help match a portfolio rather than a single project.

## What to try first

1. Define your funding thesis: which Localities, Categories, and time horizons matter to you.
2. Save a shortlist of credible Problems and (later) Mission Circles. Look for verified evidence and named Stakeholders, not only popularity.
3. Confirm the receiving NGO's bank, FCRA status, and reporting cadence outside SevaPremi before pledging.
4. Use the donation referral CTA when funding so the contribution is recorded and the referrer (often a Connector or Changeleader) is acknowledged.
5. Follow each funded mission for outcomes; missions that deliver well become candidates for replication.

## Related terms

- [Donation Referral](/help/glossary#term-donation-referral)
- [Non-custody](/help/glossary#term-non-custody)
- [What is a Solution Blueprint?](/help/solution)`,
    persona_tags: ['donor'],
    related_slugs: ['solution', 'stakeholder', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-inspiration-curator',
    locale: 'en',
    title: 'Start as an Inspiration Curator',
    summary_md:
      'A short guide for Inspiration Curators: share proven external examples - videos, news, case studies - that can become Ideas, Solution Blueprints, or new Mission Circles.',
    body_md: `## What this persona does on SevaPremi

An **Inspiration Curator** brings the outside world in. You watch civic work happen elsewhere - in another city, country, NGO, or academic study - and you know what could replicate locally. Curators are central to compounding learning across SevaPremi: a clean ward in Indore can inspire a clean ward in Guwahati.

## What you will see

When the Inspiration surface ships, curators will see a directory of verified inspirations filterable by Category and locality type, plus a submission flow that captures source URL, creator handle, language, and applicable contexts. AI extracts most metadata; curators correct and add commentary. Editorial verifies before publication.

## What to try first

1. Build a personal list of 5-10 examples you trust; YouTube videos, news stories, government program reports, NGO case studies.
2. Note what made each example work and what context it needs.
3. When the Inspiration surface ships, submit your strongest example with applicable categories and locality types tagged.
4. Pair an inspiration with a real Problem in a SevaPremi locality to create a path from inspiration to action.
5. Encourage at least one Changeleader to consider building a Solution Blueprint from an inspiration that resonates with them.

## Related terms

- [Inspiration](/help/glossary#term-inspiration)
- [What is a Solution Blueprint?](/help/solution)
- [Who is Editorial?](/help/editorial)`,
    persona_tags: ['changeleader'],
    related_slugs: ['solution', 'editorial', 'category'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-researcher',
    locale: 'en',
    title: 'Start as a Researcher or Journalist',
    summary_md:
      'A short guide for Researchers and Journalists: follow patterns across Localities and Categories, save cases, and use SevaPremi as a public record for civic stories.',
    body_md: `## What this persona does on SevaPremi

A **Researcher or Journalist** treats SevaPremi as a longitudinal civic dataset. Patterns matter more than single Problems; what is failing where, who is responding, what is working, and how outcomes diffuse from one Locality to another. Researchers turn the platform into knowledge; journalists turn it into stories that drive accountability.

## What you will see

Researchers and journalists use saved cases, view-count signals, retrospectives, and (later) cross-Locality comparison views. You will also see patterns of stalled Problems where attention has not turned into action, which is often the most newsworthy signal.

## What to try first

1. Define a beat: a Category, a Locality, or a Stakeholder type.
2. Save 20-30 Problems and follow them over time; civic stories rarely happen in a single news cycle.
3. Use Verify only when you have personally confirmed something; otherwise rely on Save and Share for tracking.
4. Track Stakeholders' response patterns and surface the gap between commitments and outcomes.
5. When retrospectives ship, use them as primary sources; mid-mission Stories are also strong, especially Setback Stories.

## Related terms

- [What is a Locality?](/help/locality)
- [What is View Count?](/help/view-count)
- [What is a Tag?](/help/tag)`,
    persona_tags: ['researcher'],
    related_slugs: ['locality', 'view-count', 'tag', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'start-beneficiary',
    locale: 'en',
    title: 'Start as a Beneficiary',
    summary_md:
      'A short guide for Beneficiaries - people directly affected by a Problem: find Problems and missions that affect you, add evidence, and stay connected to outcomes.',
    body_md: `## What this persona does on SevaPremi

A **Beneficiary** is the person the work is for. The school child whose route is unsafe, the family whose drinking water is unreliable, the elder whose pension is delayed, the small business whose street is flooded each monsoon. SevaPremi exists to bring civic resolution to people directly affected, not to abstract issues; Beneficiaries are why the platform exists.

## What you will see

Beneficiaries see Problems and missions filtered to their Locality and life context. As the platform grows, you will also see updates from missions, support events, and outcome reports. Privacy matters: Beneficiaries can stay anonymous if needed, with editorial protecting personal details.

## What to try first

1. Pick the Locality you live, work, or study in.
2. Find Problems that describe what you are experiencing; if none exist, report one with locality, category, and a clear description.
3. Verify Problems you can personally confirm. Verification from Beneficiaries is among the strongest evidence.
4. Add evidence - a photo, a date, a brief note - when comfortable; private evidence is supported and stays out of the public record.
5. Stay connected when a Mission Circle takes up your Problem; updates and outcomes are easier to follow when you Save the related Problem and Mission.

## Related terms

- [What is a Problem?](/help/problem)
- [What does Verify mean?](/help/verify)
- [What is a Locality?](/help/locality)`,
    persona_tags: ['citizen'],
    related_slugs: ['problem', 'verify', 'locality', 'flag'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'problem',
    locale: 'en',
    title: 'What is a Problem?',
    summary_md:
      'A Problem is a community-reported civic issue that SevaPremi tracks from first signal through ideas, stakeholders, missions, and outcomes.',
    body_md: `## Definition

A **Problem** is a structured record of something that needs to be fixed in a real place. It may start as a resident noticing waterlogging, a school needing safer access, a public toilet falling into disrepair, or a health risk that people keep discussing offline. In SevaPremi, a Problem is not just a complaint box entry. It has a title, location, category, tags, evidence, public signals, and a stage in the resolution journey.

## Why It Matters in SevaPremi

Problems are the platform's main trigger for visibility. Once a Problem exists, the system can connect it to a Locality, relevant Stakeholders, possible Ideas, and eventually a reusable Solution Blueprint or Mission Circle. This prevents civic work from depending on scattered WhatsApp threads or one person's memory. A well-described Problem gives citizens a place to gather evidence, gives experts something concrete to validate, and gives funders or institutions a clear reason to act.

## What Happens When You Interact

When you open a Problem, your view contributes a lightweight reach signal. When you Like, Verify, Save, Share, or Flag it, the action is recorded with the right privacy level. Public reactions help show community concern, while private flags route risk to moderation. Adding an Idea moves the Problem from visibility toward possible action. As more people interact, the Trust Engine can rank the Problem more intelligently and the CTA Engine can show persona-specific next steps.

## Related Terms

- [Locality](/help/locality)
- [Verify](/help/verify)
- [Idea](/help/idea)`,
    persona_tags: [
      'citizen',
      'activist',
      'expert',
      'stakeholder',
      'donor',
      'changeleader',
      'researcher',
    ],
    related_slugs: ['locality', 'verify', 'idea'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'idea',
    locale: 'en',
    title: 'What is an Idea?',
    summary_md:
      'An Idea is an early suggestion for solving a Problem before it becomes a verified Solution Blueprint or a Mission Circle plan.',
    body_md: `## Definition

An **Idea** is an early suggestion for how a Problem could be solved. It can be practical, speculative, borrowed from another place, or based on personal experience. Ideas are intentionally lighter than Solution Blueprints. They do not need a full budget, expert sign-off, or step-by-step plan before they are shared. Their job is to open the solution space while the Problem is still being understood.

## Why It Matters in SevaPremi

SevaPremi is built for problem resolution, not only problem reporting. Ideas are the bridge between "this is broken" and "here is what we might do next." They let residents, volunteers, connectors, and experts contribute without taking on a leadership role immediately. A strong Idea can reveal a low-cost fix, point to a government scheme, name a missing stakeholder, or surface a model that worked in another Locality. Over time, promising Ideas can be shaped into Solution Blueprints that other Mission Circles can reuse.

## What Happens When You Interact

When you add an Idea, it becomes visible on the related Problem. Others can read it, react to it, save it, share it, or build on it in later planning. Editorial and Changeleaders may notice Ideas that gather support or evidence. If an Idea is strong enough to become reusable, it can move into the Blueprint pipeline, where AI screens for safety and spam before human review. Interacting with Ideas helps the platform detect which possible solutions deserve deeper work.

## Related Terms

- [Problem](/help/problem)
- [Solution Blueprint](/help/solution)
- [Category](/help/category)`,
    persona_tags: ['citizen', 'activist', 'expert', 'changeleader', 'connector'],
    related_slugs: ['problem', 'solution', 'category'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'solution',
    locale: 'en',
    title: 'What is a Solution Blueprint?',
    summary_md:
      'A Solution Blueprint is a reviewed, reusable action plan that helps Action Circles solve similar Problems across Localities.',
    body_md: `## Definition

A **Solution Blueprint** is a reusable action plan for a class of civic Problems. It explains what to do, who should be involved, what evidence matters, what risks to watch, and how progress can be measured. A Blueprint is more complete than an Idea because it is meant to be copied into real work. It is not tied to one Locality, although it may include local adaptation notes.

A Blueprint is the method, not the doing. When a group actually runs it in a specific place, that is an **Action Circle**. One Blueprint can be adopted by many Action Circles, in many Localities, in parallel. A **Mission** sits above them: a broader programme that can link to several Blueprints at once.

## Why It Matters in SevaPremi

Many communities face similar Problems but repeatedly start from zero. Solution Blueprints let SevaPremi compound learning. If a ward finds a reliable way to clean a dumping hotspot, run a school safety audit, or coordinate a health camp, that method should become easier for the next Locality to adopt. Blueprints also make expert knowledge usable. Domain Experts and experienced Changeleaders can turn their knowledge into plans that citizens, volunteers, stakeholders, and funders can understand.

## What a Blueprint Carries

- **Methodology** — the step-by-step approach
- **Materials required** — what you need to procure or borrow
- **Duration estimate** — how long the work typically takes
- **Cost range** — a typical INR band, minimum and maximum
- **Volunteers minimum** — how many hands the work really needs
- **Applicable categories** — which [problem categories](/help/applicable-categories) it addresses
- **Applicable locality types** — [what kinds of place](/help/applicable-locality-type) it works in
- **Inspired by** — an optional backlink to the [Inspiration](/help/inspiration) that triggered it

## Who Can Author One

Anyone with a SevaPremi account can draft a Blueprint. Submitting it for review moves it into the [verification queue](/help/verification-queue): AI screens for spam and for similarity to existing Blueprints, then a domain [Verifier](/help/verifier) or editorial approves or rejects it. Only Blueprints in the \`active\` state appear in the public directory — drafts and in-review Blueprints stay visible to their author and reviewers.

## What Happens When You Interact

When you read a Solution Blueprint, you can understand the work before committing. If you are a Changeleader, a published Blueprint can anchor an Action Circle. If you are an expert, you may verify, improve, or author Blueprints in your domain. If you are a donor or stakeholder, the Blueprint helps you see whether the proposed work is realistic.

## Why Method Is Separated From Execution

Keeping the Blueprint separate from the Action Circle that runs it means good solutions spread by adoption instead of reinvention, the platform learns which methods actually hold up across contexts, and verification happens once per Blueprint rather than once per Locality.

## Related Terms

- [Idea](/help/idea) — the lighter, problem-specific suggestion a Blueprint can grow from
- [Verify](/help/verify)
- [Stakeholder](/help/stakeholder)`,
    persona_tags: [
      'expert',
      'changeleader',
      'donor',
      'activist',
      'stakeholder',
      'citizen',
      'inspiration_curator',
      'researcher',
    ],
    related_slugs: ['idea', 'verify', 'stakeholder', 'verifier'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'stakeholder',
    locale: 'en',
    title: 'Who is a Stakeholder?',
    summary_md:
      'A Stakeholder is an organisation or role with responsibility, authority, evidence, resources, or influence around a Problem.',
    body_md: `## Definition

A **Stakeholder** is a real-world organisation, office, group, or representative that can affect a Problem. Stakeholders can include municipal departments, panchayats, schools, hospitals, NGOs, RWAs, resident groups, service providers, local businesses, or individual officials acting in a known capacity. The key idea is responsibility or influence: a Stakeholder is someone the work must inform, invite, persuade, verify with, or coordinate around.

## Why It Matters in SevaPremi

Most civic Problems stall because responsibility is unclear. People may know something is wrong, but not who owns the fix, who can supply data, who must approve work, or who can execute safely. SevaPremi names Stakeholders so accountability and collaboration become visible. A Problem linked to the right Stakeholders is easier for citizens to understand, easier for Changeleaders to plan around, and easier for institutions to respond to without losing context.

## What Happens When You Interact

When you view a Stakeholder, you can see how they are connected to Problems, Localities, and future missions. If you represent that organisation, claiming or responding through the platform helps keep the public record accurate. If you tag a Stakeholder on a Problem, the relationship may need editorial review before it is treated as verified. Mission Circles can invite Stakeholders to support research, approvals, funding, execution, or monitoring. Their responses become part of the trust record for the work.

## Related Terms

- [Problem](/help/problem)
- [Locality](/help/locality)
- [Verify](/help/verify)`,
    persona_tags: ['citizen', 'stakeholder', 'changeleader', 'connector', 'researcher'],
    related_slugs: ['problem', 'locality', 'verify'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'locality',
    locale: 'en',
    title: 'What is a Locality?',
    summary_md:
      'A Locality is the place context that anchors Problems, Stakeholders, feeds, missions, and civic evidence on SevaPremi.',
    body_md: `## Definition

A **Locality** is the geographic context for civic work on SevaPremi. It can be a ward, village, pincode, town, taluka, district, city, state, or another mapped unit used to organise public action. A Locality is more than a label on an address. It controls what appears near you, which Stakeholders are relevant, and how a Problem connects to surrounding areas.

## Why It Matters in SevaPremi

Civic action depends on place. A broken drain, unsafe crossing, missing clinic, or polluted lake is not equally actionable everywhere; it belongs to a governance structure, a community, and a set of nearby people. Localities let the Matching Engine prioritise Problems and missions that fit your chosen area. They also help researchers and journalists see patterns across places, and help funders compare needs without flattening local realities.

## What Happens When You Interact

When you choose a primary Locality, the home feed can show nearby Problems, active Mission Circles, and relevant Stakeholders first. Following another Locality lets you monitor places where you live, work, study, fund, or have family ties. When you post a Problem, the selected Locality helps route it to the right category, stakeholder suggestions, and public page. If a Mission Circle succeeds in one Locality, the result can inform similar work elsewhere.

## Related Terms

- [Problem](/help/problem)
- [Stakeholder](/help/stakeholder)
- [View Count](/help/view-count)`,
    persona_tags: ['citizen', 'activist', 'changeleader', 'researcher', 'donor'],
    related_slugs: ['problem', 'stakeholder', 'view-count'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'verify',
    locale: 'en',
    title: 'What does Verify mean?',
    summary_md:
      'Verify is a public ground-truth signal that says you have personally observed a Problem or can confirm the claim.',
    body_md: `## Definition

**Verify** means you are adding a ground-truth signal to a Problem. You are not simply saying that the issue matters to you; you are saying you can confirm that it exists or that the claim is substantially accurate. Verification is available to ordinary users and is different from expert validation. A resident can Verify a flooded lane because they saw it. A credentialed expert may later validate the technical risk through an endorsement.

## Why It Matters in SevaPremi

SevaPremi needs to separate attention from evidence. Likes show concern, but Verifications show that multiple people can confirm the Problem in the real world. This helps the Trust Engine avoid ranking only the loudest posts. Verified Problems become easier for Stakeholders to take seriously, easier for Editorial to prioritise, and easier for Changeleaders to convert into action. Verification also protects communities from fabricated or exaggerated claims.

## What Happens When You Interact

When you Verify, the Problem records your signal and may update its verification count. Depending on the product surface, you may be asked for optional context, such as a note, photo, or local detail. Your verification can influence ranking, local feeds, and editorial queues. If later evidence shows the Problem was inaccurate, moderation can review the record. Verification should be used only when you have direct knowledge or a reliable basis for confirming the issue.

## Related Terms

- [Problem](/help/problem)
- [Like](/help/like)
- [Moderation](/help/moderation)`,
    persona_tags: ['citizen', 'expert', 'activist', 'stakeholder'],
    related_slugs: ['problem', 'like', 'moderation'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'editorial',
    locale: 'en',
    title: 'Who is Editorial?',
    summary_md:
      "Editorial is SevaPremi's human trust and quality function for review, verification, moderation, and help content upkeep.",
    body_md: `## Definition

**Editorial** is SevaPremi's human trust and quality function. It is not a public persona that users choose during onboarding. It is the internal role responsible for reviewing sensitive content, verifying certain records, maintaining help articles, and making sure the platform stays useful, safe, and understandable. Editorial work complements community signals and AI screening; it does not replace them.

## Why It Matters in SevaPremi

Public problem-solving needs judgment. A platform that only counts reactions can be gamed, and a platform that lets AI write directly can make unsafe mistakes. Editorial gives SevaPremi a human checkpoint for trust-relevant decisions: Stakeholder verification, moderation outcomes, published help content, and Solution Blueprint review. This supports the rule that AI suggestions do not silently change domain tables. It also gives users confidence that important disputes and safety issues are reviewed by people.

## What Happens When You Interact

Most users interact with Editorial indirectly. When you Flag content, the moderation queue becomes part of Editorial's workflow. When you submit content that needs review, such as a Stakeholder claim or a future Blueprint, Editorial may approve, request changes, reject, or escalate it. When Editorial updates a help article, the public article changes for everyone. Trust-relevant decisions should be recorded so the platform can explain what changed and why.

## Related Terms

- [Moderation](/help/moderation)
- [Flag](/help/flag)
- [Solution Blueprint](/help/solution)`,
    persona_tags: ['citizen', 'expert', 'stakeholder', 'researcher'],
    related_slugs: ['moderation', 'flag', 'solution'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'share',
    locale: 'en',
    title: 'What does Share do?',
    summary_md:
      'Share helps a Problem, mission, or article travel beyond the app while preserving attribution and reach signals.',
    body_md: `## Definition

**Share** is the action of sending a SevaPremi page to other people. It may create a copyable link, open your device's share sheet, or prepare text for a channel such as WhatsApp, email, or a neighbourhood group. Sharing is a lightweight action, but it has an important civic role: it helps the right people discover a Problem, Story, Stakeholder page, or future Mission Circle.

## Why It Matters in SevaPremi

Civic work often spreads through trusted networks before institutions respond. A Connector may know which residents need to see a Problem. A researcher may share a pattern with a journalist. A donor may send a verified mission to a CSR colleague. SevaPremi treats sharing as part of the Action layer because awareness can unlock evidence, volunteers, expertise, or funding. Share signals also help the platform understand which items are traveling beyond their first Locality.

## What Happens When You Interact

When you Share, SevaPremi may record a share count or referral signal. The shared page remains public only if the underlying content is public; private or restricted evidence should not be exposed through sharing. Share signals are lighter than Verifications or Endorsements, but they still help the Trust Engine understand reach. If the recipient opens the link, View Count may increase, and they may be able to Like, Verify, Save, or take a persona-specific CTA.

## Related Terms

- [View Count](/help/view-count)
- [Like](/help/like)
- [Problem](/help/problem)`,
    persona_tags: ['citizen', 'activist', 'connector', 'researcher'],
    related_slugs: ['view-count', 'like', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'save',
    locale: 'en',
    title: 'What does Save do?',
    summary_md:
      'Save is a private bookmark for returning to Problems, missions, articles, or other records without making a public signal.',
    body_md: `## Definition

**Save** is a private bookmarking action. It lets you keep track of a Problem, article, mission, Stakeholder, or other record so you can return to it later. Saving is intentionally quieter than Like, Verify, or Share. It does not mean you endorse the content, confirm it, or want it broadcast to others. It means the item matters enough for your own follow-up.

## Why It Matters in SevaPremi

Different personas need memory. A citizen may save a Problem to check progress next week. A volunteer may save a future Mission Circle before joining. A journalist may collect examples for a story. A donor may compare several missions before pledging. Save gives people a low-pressure way to organise attention without adding public noise. It also helps SevaPremi understand sustained interest without treating every saved item as proof of urgency.

## What Happens When You Interact

When you Save something, it should appear in your personal saved list or dashboard. Other users should not see that you saved it. The platform may use aggregate save counts as a weak trust and relevance signal, but it should be weighted below stronger actions such as Verify or expert Endorsements. You can usually unsave later. Saving can also shape recommendations by teaching the Matching Engine which topics, Localities, or entities you return to.

## Related Terms

- [Like](/help/like)
- [Share](/help/share)
- [View Count](/help/view-count)`,
    persona_tags: ['citizen', 'activist', 'researcher', 'donor'],
    related_slugs: ['like', 'share', 'view-count'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'flag',
    locale: 'en',
    title: 'What does Flag mean?',
    summary_md:
      'Flag is a private safety action that sends possibly false, harmful, spammy, or privacy-risk content for moderation.',
    body_md: `## Definition

**Flag** is the private action for reporting content that may need review. You can Flag something because it appears false, spammy, abusive, off-topic, unsafe, duplicative, or because it exposes personal information that should not be public. Flagging is not the same as disagreeing. SevaPremi does not use public downvotes for civic disagreement because they can be weaponised against sensitive Problems.

## Why It Matters in SevaPremi

The platform handles public issues, vulnerable people, institutional reputations, and sometimes sensitive evidence. A strong Flag system protects users without turning every disagreement into a public fight. It also supports the PII rule: emails, phone numbers, precise addresses, IDs, and similar personal details must not leak through public posts. Flags help Editorial and moderation workflows find risks quickly while keeping the reporter's identity private.

## What Happens When You Interact

When you Flag content, your report is recorded privately. The author should not see who flagged them. Depending on the reason and volume of flags, the item may be prioritised for moderation, reviewed by AI as a suggestion, or sent directly to Editorial. AI does not silently remove or rewrite domain content; humans decide what action to take. Outcomes can include no action, hiding, correction, escalation, or removal under the platform rules.

## Related Terms

- [Moderation](/help/moderation)
- [Editorial](/help/editorial)
- [Problem](/help/problem)`,
    persona_tags: ['citizen', 'activist', 'stakeholder', 'researcher'],
    related_slugs: ['moderation', 'editorial', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'category',
    locale: 'en',
    title: 'What is a Category?',
    summary_md:
      'A Category groups Problems by civic domain so routing, expertise, reporting, and recommendations can work consistently.',
    body_md: `## Definition

A **Category** is the structured civic domain assigned to a Problem. Categories describe what kind of issue is being handled, such as water, roads, sanitation, public health, education, environment, safety, or governance. A Category is broader and more controlled than a Tag. It helps the platform keep similar Problems together even when people describe them in different words.

## Why It Matters in SevaPremi

Categories are routing infrastructure. They help the Matching Engine decide which users, experts, Stakeholders, and future Solution Blueprints are relevant. They help researchers compare patterns across Localities. They help funders find missions aligned with their CSR priorities. They also reduce chaos in search, because a Problem called "dirty drain," "sewage overflow," or "nala blocked" can still belong to a consistent domain.

## What Happens When You Interact

When you create or edit a Problem, the platform may ask you to choose a Category or accept a suggested one. AI can recommend a Category, but important writes should still be confirmed by a human workflow. If a Category is wrong, the Problem may reach the wrong audience, so Editorial or authorised moderators can correct it. When you browse by Category, you are asking SevaPremi to show related Problems, Blueprints, and eventually missions across one civic domain.

## Related Terms

- [Problem](/help/problem)
- [Tag](/help/tag)
- [Solution Blueprint](/help/solution)`,
    persona_tags: ['citizen', 'expert', 'researcher', 'donor', 'changeleader'],
    related_slugs: ['problem', 'tag', 'solution'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'tag',
    locale: 'en',
    title: 'What is a Tag?',
    summary_md:
      'A Tag is a flexible keyword that captures specific context a broader Category may not express on its own.',
    body_md: `## Definition

A **Tag** is a flexible keyword attached to a Problem, article, or other content item. Tags capture details that may be too specific for the Category system. For example, a water Category may include tags such as stormwater, borewell, sewage, lake, tanker, or contamination. Tags can reflect materials, causes, affected groups, seasons, nearby places, or recurring themes.

## Why It Matters in SevaPremi

Tags make discovery more precise without forcing every detail into a rigid taxonomy. A Category tells the platform the broad domain; Tags tell it the texture of the issue. They help users find similar Problems, help researchers notice patterns, and help the Matching Engine learn what each person cares about. Tags also make future replication easier: a successful mission tagged "school-safety" and "traffic-calming" can inform similar work even if the Category is broader.

## What Happens When You Interact

When you add or select Tags, the platform may suggest existing terms so the same concept does not fragment across spellings. Editorial may later merge, approve, or replace tags to keep the registry useful. Clicking a Tag can show related Problems or articles. Repeatedly saving, verifying, or joining work with certain Tags may influence your recommendations. Tags are not proof, endorsements, or categories by themselves; they are discovery clues.

## Related Terms

- [Category](/help/category)
- [Problem](/help/problem)
- [Save](/help/save)`,
    persona_tags: ['citizen', 'expert', 'researcher', 'activist'],
    related_slugs: ['category', 'problem', 'save'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'like',
    locale: 'en',
    title: 'What does Like mean?',
    summary_md:
      'Like is a lightweight public reaction that says an issue matters to you, without claiming direct evidence or expertise.',
    body_md: `## Definition

**Like** is the lightest public reaction on SevaPremi. It says, "this matters to me" or "I want this to receive attention." A Like does not mean you personally observed the Problem, professionally validated it, or committed to help solve it. It is a concern signal, not a proof signal.

## Why It Matters in SevaPremi

Even lightweight concern matters when many people express it. Likes can show that a Problem has community attention, that an article is useful, or that a future mission is gaining public support. However, SevaPremi deliberately separates Likes from Verify and Endorse because civic platforms need evidence and trust, not only popularity. A Problem with fewer Likes but strong local verification may deserve higher priority than a viral post with little evidence.

## What Happens When You Interact

When you Like something, the public count may increase and the action may feed ranking or recommendations. You can usually unlike later. Likes may shape your own feed by showing the Matching Engine what kinds of Problems, Localities, or Categories interest you. They are weighted below Verifications and Endorsements in trust-sensitive contexts. If you want to say you have seen the issue yourself, use Verify. If you hold a relevant authority badge and can provide evidence, use an endorsement action when available.

## Related Terms

- [Verify](/help/verify)
- [Share](/help/share)
- [Problem](/help/problem)`,
    persona_tags: ['citizen', 'activist', 'connector'],
    related_slugs: ['verify', 'share', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'view-count',
    locale: 'en',
    title: 'What is View Count?',
    summary_md:
      'View Count is a reach signal showing how often a public page has been opened, weighted below active trust actions.',
    body_md: `## Definition

**View Count** is the number of times a public SevaPremi page has been opened. It can apply to Problems, future Mission Circles, articles, Stakeholders, or other public entities. View Count is a reach signal: it shows that people are seeing an item, but it does not tell us whether they agree, have evidence, or plan to act.

## Why It Matters in SevaPremi

Reach can still be useful. A Problem with many views may be spreading through local networks. A help article with high views may reveal that users are confused about a term. A Stakeholder page with sudden traffic may indicate public attention around an issue. SevaPremi can use View Count to understand awareness while still protecting the Trust Engine from treating attention as truth. Views are weaker than Likes, Verifications, Saves, Shares, and Endorsements.

## What Happens When You Interact

When you open a tracked page, the platform may increment or deduplicate a view. Repeated refreshes, bots, or accidental opens should not be treated as meaningful civic support. View Count may appear on cards or detail pages to show reach. It may influence ranking lightly, especially when combined with stronger signals. If a page has many views but few actions, that can also teach the product team where users need clearer CTAs or better help content.

## Related Terms

- [Share](/help/share)
- [Like](/help/like)
- [Save](/help/save)`,
    persona_tags: ['citizen', 'researcher', 'connector', 'donor'],
    related_slugs: ['share', 'like', 'save'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'inspiration',
    locale: 'en',
    title: 'What is an Inspiration?',
    summary_md:
      'An Inspiration is a proven external example — a video, news story, or case study — that can spark Ideas, Solution Blueprints, or new Mission Circles on SevaPremi.',
    body_md: `## Definition

An **Inspiration** is an externally-sourced example of civic action that worked somewhere in the world. It could be a YouTube video of a village that solved its waste problem, a news article about a city that improved its public transport, a government report on a successful health campaign, or an NGO case study that shows a replicable model. Inspirations are shared by Inspiration Curators, verified by Editorial, and made discoverable by Category and locality type.

## Why It Matters in SevaPremi

Most communities facing a problem do not need to invent a solution from scratch. Someone, somewhere, has already tried something useful. Inspirations let SevaPremi bridge that knowledge gap. A verified Inspiration can give a Changeleader the confidence to propose a Solution Blueprint, give a Problem page a concrete next step, and give citizens a sense that resolution is possible.

## What Happens When You Submit

When you share an Inspiration, the platform uses AI to extract the source platform, creator handle, content language, and thumbnail from the URL. You then confirm the extracted details, add your commentary, and select the relevant Categories and locality types. The submission goes to Editorial as in-review before becoming public. Once verified, the Inspiration appears in the directory and can be linked from Problem pages as a reference for possible action.

## Related Terms

- [Idea](/help/idea)
- [Solution Blueprint](/help/solution)
- [Editorial](/help/editorial)`,
    persona_tags: ['citizen', 'inspiration_curator', 'changeleader'],
    related_slugs: ['idea', 'solution', 'editorial', 'category'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'applicable-locality-type',
    locale: 'en',
    title: 'Where does this Inspiration apply?',
    summary_md:
      'Applicable locality type tags an Inspiration with the scale at which it is most relevant — from a single urban ward to a national programme.',
    body_md: `## Definition

**Applicable locality type** describes the geographic scale at which an Inspiration is most relevant. The options range from Urban Ward and Rural Village through Panchayat, Taluka, District, City, and State, up to National. A clean-ward programme from Indore may be most relevant at City or District scale. A community radio network may apply at State or National scale. A rooftop composting model may suit Urban Ward or Rural Village.

## Why It Matters in SevaPremi

Inspirations that worked at the wrong scale can mislead Changeleaders into plans that are too ambitious, too narrow, or structurally mismatched. Tagging the applicable locality types lets the Matching Engine surface Inspirations to users in matching Localities, and helps Changeleaders judge whether the model fits their context before investing time in a Solution Blueprint.

## What Happens When You Tag

When you submit an Inspiration, you choose one or more locality types that best describe where the model works. These tags do not mean the Inspiration cannot work elsewhere; they mean it has been shown to work at that scale. Editorial may adjust the tags during verification if the source evidence suggests a different scope.

## Related Terms

- [Inspiration](/help/inspiration)
- [Locality](/help/locality)
- [Solution Blueprint](/help/solution)`,
    persona_tags: ['inspiration_curator', 'changeleader'],
    related_slugs: ['inspiration', 'locality', 'solution'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'locality-digest',
    locale: 'en',
    title: 'What you will get in the Locality Digest',
    summary_md:
      'The Locality Digest is a free weekly email that summarises what is actually moving in your locality — problems gaining attention, missions forming, and stories worth knowing.',
    body_md: `## Definition

The **Locality Digest** is a curated weekly note sent to subscribers who opt in with their email address. It covers what is changing in a chosen Locality on SevaPremi: Problems that have gained new reactions or verifications, Mission Circles that have recently formed or updated, and stories from completed work. The tone is factual and calm — a weekly briefing, not a push-alert feed.

## What it is not

The Digest does not generate its own news. It surfaces what the community has already reported, verified, or resolved on SevaPremi. If your Locality has had a quiet week, you may receive a brief note or nothing at all.

## How to subscribe

Visit the Locality Digest signup page, enter your email, select your Locality from the list, and choose whether to receive feature and campaign updates from SevaPremi. Subscription is free. No account is required, though logged-in users can link their profile.

## How to unsubscribe

Every Digest email contains a one-click unsubscribe link. Clicking it cancels your subscription immediately. You can also request removal by contacting SevaPremi editorial.

## Related Terms

- [Locality](/help/locality)
- [Problem](/help/problem)`,
    persona_tags: ['citizen', 'activist', 'researcher', 'beneficiary'],
    related_slugs: ['locality', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'crisis-mode',
    locale: 'en',
    title: 'Why we publish a Crisis page',
    summary_md:
      'A Crisis page is an emergency landing page that puts verified helplines first, names the editor on shift, and keeps the tone calm — no anger amplification, no perpetrator naming.',
    body_md: `## Definition

A **Crisis page** on SevaPremi is a special public page declared by Editorial for situations that require immediate, calm, and trustworthy information. It differs from a Problem page: it is not community-reported and it is not waiting for reactions or mission formation. It is a single URL that can be shared by anyone — a teacher, a health worker, a panchayat leader — to give people direct access to verified emergency contacts and calm context.

## What you will see on a Crisis page

1. **Emergency helplines at the top** — every Crisis page opens with verified phone numbers, organisation names, and available hours. These are confirmed by Editorial before the page goes live.
2. **Named editor on shift** — the person currently watching the page is identified by name so the community knows a human is present.
3. **Calm factual copy** — no anger amplification, no perpetrator naming, no inflammatory framing. The tone is modelled on public health communications: clear, accurate, and de-escalating.
4. **Off-ramp guidance** — when appropriate, a section at the bottom tells people what to do if the immediate crisis has passed or where to go next.
5. **Closed notice** — when Editorial resolves the crisis, the page updates with a closed status. The page stays accessible so the record is not lost.

## Crisis categories

Mental health · Public health · Child safety · Environmental disaster · Women safety · Other emergency. Category determines which helplines are seeded first and which editorial checklist applies.

## What Editorial does before publishing

- Confirms each helpline number is currently active.
- Applies the charter classifier to the body copy to catch any tone violations.
- Names an editor on shift who will monitor the page and handle corrections.
- Sets the applicable Locality if the crisis is geographically specific.

## Related Terms

- [Editorial](/help/editorial)
- [Moderation](/help/moderation)`,
    persona_tags: ['citizen', 'beneficiary', 'activist', 'researcher'],
    related_slugs: ['editorial', 'moderation'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'moderation',
    locale: 'en',
    title: 'What is Moderation?',
    summary_md:
      'Moderation is the safety and quality process for reviewing flags, AI suggestions, disputed claims, and risky content.',
    body_md: `## Definition

**Moderation** is the process that keeps SevaPremi's public record accurate, safe, civil, and privacy-aware. It includes user Flags, automated screening, human Editorial review, and recorded actions. Moderation can apply to Problems, Ideas, Stakeholders, comments when they ship, help content, and future mission updates. It is not a popularity contest and it is not meant to suppress ordinary disagreement.

## Why It Matters in SevaPremi

The platform deals with real people, real institutions, and real public issues. False claims can harm trust. Spam can bury genuine Problems. Personal information can put people at risk. SevaPremi's moderation model exists so users can contribute openly while still having guard rails. It also supports the AI rule: AI may classify or suggest, but it does not silently write outcomes to domain tables. Human review remains the authority for trust-relevant action.

## What Happens When You Interact

When you Flag content, you feed the moderation workflow privately. When AI screens new content, its result should land as a suggestion for human handling. Editorial may approve, hide, remove, request edits, merge duplicates, or escalate the item. Serious actions should be auditable. If your own content is moderated, you may receive an explanation or next step depending on the surface. Moderation quality directly affects whether citizens, experts, stakeholders, and funders can trust the platform.

## Related Terms

- [Flag](/help/flag)
- [Editorial](/help/editorial)
- [Verify](/help/verify)`,
    persona_tags: ['citizen', 'expert', 'stakeholder', 'researcher'],
    related_slugs: ['flag', 'editorial', 'verify'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'verify-reaction',
    locale: 'en',
    title: 'What does Verify mean?',
    summary_md:
      "Verify is a reaction you can give a Problem when you have personally witnessed the situation. It adds more weight than a Like and feeds the Trust Engine's priority ranking.",
    body_md: `## Definition

**Verify** is a reaction on SevaPremi that means: "I have seen this with my own eyes or confirmed it through a direct, reliable source." It is distinct from a Like, which means you agree the Problem matters. A Verify is an attestation of existence.

## How it works

When you tap Verify on a Problem, your reaction is recorded and the Problem's \`verify_count\` increases. The Trust Engine uses verify counts — weighted by the verifier's locality proximity and (in future phases) their authority credentials — to rank problems in the feed. A problem with many local verifies surfaces higher than one with the same number of Likes.

## Verify with evidence

If you have a photo, short note, or precise location to attach to your Verify, you can add it through the "Verify with evidence" flow. This creates a \`post_verification\` record with your photo or note visible to Editorial and future verifiers. Evidence-bearing verifies carry more weight in the Trust Engine.

## What Verify is not

- It is not an endorsement of a particular Solution or Mission.
- It is not a formal legal or technical validation (that requires an authority badge — see Domain Expert persona).
- It is not the same as Flag. A flag is private and goes to Editorial; a Verify is public.

## Related Terms

- [Like](/help/like)
- [Verify (general)](/help/verify)
- [Domain Expert](/help/start-expert)`,
    persona_tags: ['citizen', 'activist'],
    related_slugs: ['like', 'verify', 'start-expert'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'editorial-inbox',
    locale: 'en',
    title: 'How editorial reviews AI drafts',
    summary_md:
      'The Editorial Inbox is the single queue where every AI-generated suggestion waits for a human decision before it can affect the platform.',
    body_md: `## Definition

The **Editorial Inbox** is an internal tool that shows every suggestion generated by SevaPremi's AI surfaces — Locality Pulse analyses, Charter classifier results, Distress signals, and Social Drafter posts — in a single reviewable queue.

## Why it exists

SevaPremi's hard rule is that AI never silently writes. An AI model may classify, summarise, or draft content, but it cannot directly update domain tables or publish content. The Editorial Inbox is the checkpoint: an editor reads every AI output, decides to Accept, Reject, Escalate, or request more information, and only then does the system act.

## What you see in the inbox

Each item in the inbox shows:
- **Surface** — which AI system produced it (Locality Pulse, Charter, Distress, Social Drafter).
- **Kind** — the specific output type (e.g. \`social_post_draft\`, \`charter_score\`).
- **Payload** — the full AI output as structured data.
- **Cost** — the API cost in USD and the model used.
- **Received** — how long ago the suggestion was generated.

## Decisions

- **Accept** — the output is approved; the relevant downstream action runs (e.g. the social draft is ready to copy to the publishing platform).
- **Reject** — the output is discarded; no further action.
- **Escalate** — another editor or a subject matter expert should review.
- **Need Info** — the suggestion is held until more context is provided.

Every decision is logged in \`audit_log\` with the decider's identity and a timestamp.

## Related Terms

- [Moderation](/help/moderation)
- [Editorial](/help/editorial)`,
    persona_tags: ['changeleader', 'researcher', 'expert'],
    related_slugs: ['moderation', 'editorial'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'vastra-referral',
    locale: 'en',
    title: 'Why every story has a Vastra chip',
    summary_md:
      "The Vastra chip on a story page is a referral link that connects the story's proven outcome with Vastra's marketplace for ethically made Indian goods.",
    body_md: `## Definition

**Vastra** is SevaPremi's sister platform — a marketplace for authentic, ethically produced Indian goods, connecting artisan communities directly to buyers. When a story on SevaPremi demonstrates a successful outcome for an artisan or weaver community, a **Vastra chip** appears on the story page. Clicking it takes you to the relevant Vastra listing or collection.

## Why the chip appears

SevaPremi is not a commerce platform, and it does not take a cut of transactions. The chip is purely informational: it shows that real community work can lead to a real product or livelihood. If the story's Mission Circle helped a weaving collective regain clean water access or funding, the Vastra chip gives the reader a concrete next step to support that community through a purchase.

## What happens when you click

Your click is recorded as a \`story_to_vastra_clickthrough\` — anonymous if you are not signed in, attributed to your account if you are. SevaPremi reports aggregated clickthrough data to its own team for impact measurement. No personal data is sold or shared with Vastra's commerce infrastructure.

## When the chip does not appear

Not every story has a Vastra chip. The chip appears only when:
1. The Mission Circle explicitly tagged an artisan or craft community as a Stakeholder.
2. Vastra has a live listing for that community or region.
3. Editorial has approved the referral linkage.

If Vastra is not yet live in your region, the chip points to a "coming soon" holding page.

## Related Terms

- [Stories](/help/solution)
- [Mission Circle](/help/start-changeleader)
- [Stakeholder](/help/stakeholder)`,
    persona_tags: ['citizen', 'donor', 'changeleader', 'researcher'],
    related_slugs: ['solution', 'stakeholder', 'start-changeleader'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'saathi',
    locale: 'en',
    title: 'What is a Saathi?',
    summary_md:
      'A Saathi is the official, verified ground-leader for one defined area of about 10,000 residents on SevaPremi. Vertical-agnostic, accountable, public.',
    body_md: `## Definition

A **Saathi** is the official, authorised, verified ground-leader for one defined geographic area on SevaPremi — typically a polygon or radius covering about 10,000 residents and at least 1,000 SevaPremi members. One Saathi per area. The Saathi is **vertical-agnostic** — they shepherd any problem in their area, not just one cause.

## What a Saathi does

- **Verifies problems on the ground** — turns community signals into trustworthy public records.
- **Recruits Changeleaders** for Mission Circles in the area.
- **Connects stakeholders** — RWAs, panchayat, local government, NGOs, schools, hospitals.
- **Trains the next cohort** of volunteers and Saathis. Saathis multiply Saathis.
- **Surfaces inspirations** from the area so other localities can learn from what already works.
- **Anchors a monthly area review** with the Local Leaders Forum.
- **Is the human face of SevaPremi locally** — the person you call when something needs to happen on the ground.

## How someone becomes a Saathi

Through the [SevaPremi Saathi Fellowship](/help/saathi-fellowship): a 500-hour, 3-6 month, no-fees fellowship that ends with the authorised Saathi badge. Selection is rubric-based and public — no founder appointments.

## After Saathi

The Saathi badge is rung 1 of a public, merit-earned ladder: Saathi → Senior Saathi → Anchor → Regional Anchor → Locality Steward / Solution Steward. Every promotion needs evidence — missions led, outcomes verified, cohort feedback, Local Leaders Forum endorsement.

## Related terms

- [Saathi Fellowship](/help/saathi-fellowship)
- [Changeleader](/help/changeleader)
- [Mission Circle](/help/mission-circle)
- [Local Leaders Forum](/help/local-leaders-forum)`,
    persona_tags: ['changeleader', 'activist', 'connector', 'citizen'],
    related_slugs: ['saathi-fellowship', 'changeleader', 'mission-circle', 'local-leaders-forum'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'saathi-fellowship',
    locale: 'en',
    title: 'What is the Saathi Fellowship?',
    summary_md:
      'A 500-hour, 3-6 month, no-fees fellowship that trains the next generation of community leaders. Outcome-tied stipend. No salary. Authorised Saathi badge on completion.',
    body_md: `## Definition

The **SevaPremi Saathi Fellowship** is the structured 3-6 month on-ramp into the [Saathi role](/help/saathi). It is a fellowship, not employment. Inspired by Ashoka's Young India Fellowship, with three deliberate differences: no tuition fees, a stipend tied to verified outcomes (not a salary), and ground-embedded — fellows bring their own area rather than being assigned one.

## What the fellowship looks like

- **500 hours** of fieldwork over **3-6 months** (≈20-40 hours per week).
- **6-week curriculum** running alongside live fieldwork — online modules plus two in-person weekends.
- **Apprenticeship** under a Senior Saathi or the Founding Cohort.
- **Outcome-tied stipend** — money flows because the work happens, not for showing up.
- **Authorised Saathi badge** on completion, with a verifiable public track record.

## Who it is for

Mostly youth (18-30), but open to anyone youthful in spirit. Six selection factors apply: time commitment, Charter alignment, locality embeddedness, communication ability, conflict-resolution disposition, and no active electoral or political-party role in the last 5 years.

## Where to apply

Express interest at [/be-a-sevapremi-saathi](/be-a-sevapremi-saathi). We form Cohort #1 once we have 30+ qualified expressions of interest.

## Related terms

- [Saathi](/help/saathi)
- [Changeleader](/help/changeleader)
- [Local Leaders Forum](/help/local-leaders-forum)`,
    persona_tags: ['changeleader', 'activist', 'connector', 'citizen'],
    related_slugs: ['saathi', 'changeleader', 'local-leaders-forum'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'kendra',
    locale: 'en',
    title: 'What is a Kendra?',
    summary_md:
      'A Kendra is the locality’s anchor surface on SevaPremi. It can be entirely virtual at first; physical only when a host offers space and a few criteria are met.',
    body_md: `## Definition

A **Kendra** is the anchor surface for a locality on SevaPremi. It can be entirely **virtual** — a persona-shaped page at \`/kendra/[locality-slug]\` that surfaces the locality feed, Mission Circles, named Saathis, Local Leaders Forum members, monthly digest, RSVP-able events, and donation referrals.

A **physical Kendra** activates only when the locality meets a small set of criteria — at least three active Saathis, at least one Mission Circle with a verified outcome, a host commitment letter (school, RWA hall, sacred ground, NGO office), and a Locality Steward designation or a path to one within six months. There is **no paid real estate** in the first year. Physical Kendras have a small board with the Charter laminated, the Saathi roster, the mission-cycle calendar, helpline numbers, and a notebook for problems no one has typed in yet.

## Why this matters

A Kendra makes the platform legible to the locality. It is the answer to "where do I go in person?" — when there is somewhere to go. Until then, the virtual Kendra serves the same role online.

## Related terms

- [Saathi](/help/saathi)
- [Local Leaders Forum](/help/local-leaders-forum)
- [Mission Circle](/help/mission-circle)`,
    persona_tags: ['citizen', 'changeleader', 'connector'],
    related_slugs: ['saathi', 'local-leaders-forum', 'mission-circle'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'local-leaders-forum',
    locale: 'en',
    title: 'What is the Local Leaders Forum?',
    summary_md:
      'The Local Leaders Forum is the ground-truth voice for a locality. It convenes monthly with the Saathi to keep work honest and accountable to residents.',
    body_md: `## Definition

The **Local Leaders Forum** is the locality-level body that anchors ground-truth on SevaPremi. It is convened monthly by the [Saathi](/help/saathi) and is one of three Three-Mirrors review bodies — the locality’s own residents, elders, and trusted institutional voices.

## What it does

- Reviews active Mission Circles in the area for pace, fit, and unintended harm.
- Endorses candidates for Senior Saathi, Anchor, and Locality Steward promotions.
- Surfaces problems the platform has not yet recorded.
- Provides the second mirror in any conflict or escalation.

## Who is on it

At least three locality members beyond the Saathi, drawn from residents, elder voices, and trusted local institutions. Not a self-selected group — the Saathi proposes the slate, the cohort confirms.

## Why this matters

SevaPremi refuses to let headquarters decide what is happening on the ground. The Local Leaders Forum is how that refusal is operationalised at the locality level.

## Related terms

- [Saathi](/help/saathi)
- [Kendra](/help/kendra)
- [Mission Circle](/help/mission-circle)`,
    persona_tags: ['changeleader', 'connector', 'stakeholder'],
    related_slugs: ['saathi', 'kendra', 'mission-circle'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'charter',
    locale: 'en',
    title: 'The SevaPremi Charter',
    summary_md:
      'The Charter is the foundational text of SevaPremi. It defines what the platform is for, what it refuses to do, and how it treats trust, money, and people.',
    body_md: `## What the Charter is

The **SevaPremi Charter** is the foundational document of the platform. It states what SevaPremi is for, what it refuses to do, and the principles that shape every operational decision — from how problems are verified to how stipends are paid to how Saathis are promoted.

## Core principles (summary)

- **Problem-resolution, not posting.** SevaPremi exists to resolve civic problems, not to host opinions about them.
- **Personas determine actions; authority badges determine trust; endorsements determine priority.**
- **Anti-MLM.** A Saathi who recruits the next Saathi receives nothing financially for it. Only your own outcomes credit you.
- **Non-custody.** SevaPremi does not custody donated funds. Donations route donor → NGO directly.
- **No government funding at the org level.** Locality-level partnerships only.
- **Religion-neutral.** Partnerships at premises and practice level, never at doctrinal level.
- **No political-party affiliation.** No active electoral or party role within the last 5 years for any Saathi.

## Where the full Charter lives

The full Charter is being assembled chapter by chapter in the public blueprints. Chapter 01 is the foundational charter and Wisdom Compass. Read it for the full text, the amendment process, and the founder-light governance model.

## Why this matters for Fellowship applicants

Saathis are public stewards of the Charter in their locality. Charter alignment is one of six selection factors for the Saathi Fellowship. We test it via interview and scenario discussion — not a quiz.

## Related terms

- [Saathi](/help/saathi)
- [Saathi Fellowship](/help/saathi-fellowship)`,
    persona_tags: ['citizen', 'changeleader', 'expert', 'stakeholder'],
    related_slugs: ['saathi', 'saathi-fellowship'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'matching-engine',
    locale: 'en',
    title: 'What is the Matching Engine?',
    summary_md:
      'The Matching Engine personalises your SevaPremi feed using locality, personas, causes, and authority badges. Output: ranked problems, missions, and inspirations.',
    body_md: `## Definition

The **Matching Engine** is the system on SevaPremi that decides what you see first. It takes your locality, the personas you hold, the causes you care about, and any authority badges you have, and ranks problems, missions, inspirations, and Solution Blueprints accordingly.

## Why this matters

Civic content is too dense to scroll through. The Matching Engine means a citizen in Bengaluru with an interest in public safety gets a different home feed than a Domain Expert verified for waste management — both relevant, both civic, but tuned to who they are and where they are.

## Inputs and outputs

- **Inputs**: locality (cookie + profile), persona tags, cause interests, authority badges, recency, your past actions (saves, verifications, joins).
- **Output**: a ranked list of items per surface — Near You, Needs Attention, High Impact, Suggested for You.

## Related terms

- [Trust Engine](/help/trust-engine)
- [CTA Engine](/help/cta-engine)
- [Endorsement Engine](/help/endorsement-engine)`,
    persona_tags: ['citizen', 'changeleader', 'researcher'],
    related_slugs: ['trust-engine', 'cta-engine', 'endorsement-engine'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'trust-engine',
    locale: 'en',
    title: 'What is the Trust Engine?',
    summary_md:
      'The Trust Engine ranks priority and visibility across SevaPremi using endorsements, reactions, expert validation, media coverage, and recency.',
    body_md: `## Definition

The **Trust Engine** is the system that determines which problems and missions surface first when there's competition for attention. It computes a rolling priority score from weighted endorsements, lightweight reactions, expert validation, media coverage, and recency decay.

## Why this matters

Loud doesn't mean true. A few hundred reactions on a single Problem doesn't outrank one verified expert endorsement plus a stakeholder commitment. The Trust Engine encodes that judgment in math so it's consistent across millions of items.

## How weights work

Authority badges are domain-scoped — a verified doctor's endorsement weight applies to health Problems but not to civic-engineering ones. Endorsement weight is calculated at grant time and stored alongside the endorsement; revocations create new rows so the audit trail stays intact.

## Related terms

- [Endorsement Engine](/help/endorsement-engine)
- [Matching Engine](/help/matching-engine)
- [Authority Badge](/help/authority-badge)`,
    persona_tags: ['expert', 'changeleader', 'researcher'],
    related_slugs: ['matching-engine', 'cta-engine', 'endorsement-engine'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'cta-engine',
    locale: 'en',
    title: 'What is the CTA Engine?',
    summary_md:
      'The CTA Engine returns the right primary action for a given (viewer, entity) pair on SevaPremi, so the same Problem renders different next steps to a citizen, an expert, a donor, or a connector.',
    body_md: `## Definition

The **CTA Engine** is the system that decides which primary action to render for any given pair of (viewer, entity). The same Problem shows "Add detail / Verify" to a citizen, "Validate" to a Domain Expert, "Pledge" to a Donor, "Mobilise" to a Connector, and "Respond on behalf of org" to a Stakeholder Rep.

## Why this matters

Civic platforms that show every option to every person paralyse decision-making. The CTA Engine means each viewer sees the action that would actually move the work forward from their position. No expert sees a "Verify" button when "Validate" is more useful.

## How it works

Eligibility is a pure function over (viewer's personas, viewer's authority badges, entity, entity stage). Components don't decide what to show — they render whatever the CTA Engine returns.

## Related terms

- [Personas](/help/personas)
- [Authority Badge](/help/authority-badge)
- [Endorse](/help/endorse)`,
    persona_tags: ['citizen', 'expert', 'connector', 'donor'],
    related_slugs: ['matching-engine', 'trust-engine', 'authority-badge'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'endorsement-engine',
    locale: 'en',
    title: 'What is the Endorsement Engine?',
    summary_md:
      'The Endorsement Engine handles weighted, evidence-bearing endorsements with a full audit trail. Revocations create new rows; nothing is ever deleted.',
    body_md: `## Definition

The **Endorsement Engine** is the system on SevaPremi that handles heavy, weighted endorsements — distinct from the lightweight reactions (like, save, verify, share). Endorsements come in four kinds: validate (expert technical), verify_local (ground-truth resident), amplify (influence-driven boost), and fund_committed (donor pledge).

## Why this matters

Endorsements carry weight; reactions don't. A verified doctor's "validate" on a health Problem moves it up the priority queue meaningfully more than a thousand likes from anonymous accounts. The Endorsement Engine is the math that makes that real, and the audit log that makes it accountable.

## Audit and revocation

Endorsements are public and revocable. A revocation does not DELETE the original row — it creates a new row with revoked_at set. The audit trail stays intact forever. Editorial can override weights; overrides are logged.

## Related terms

- [Trust Engine](/help/trust-engine)
- [Authority Badge](/help/authority-badge)
- [Endorse](/help/endorse)`,
    persona_tags: ['expert', 'donor', 'changeleader'],
    related_slugs: ['trust-engine', 'authority-badge', 'matching-engine'],
    video_url: null,
    published_at: publishedAt,
  },
  // -------------------------------------------------------------------------
  // P2.7.2 PR 1: Saathi application help-anchor stubs.
  // Editorial fills full bodies later; these are the minimum needed to satisfy
  // CLAUDE.md hard rule 12 ("HelpAnchor on every novel platform term").
  // -------------------------------------------------------------------------
  {
    slug: 'saathi-application',
    locale: 'en',
    title: 'What is the Saathi application?',
    summary_md:
      'The full Saathi Fellowship application — distinct from the lightweight expression of interest. We collect identity, a video introduction, the duration you can commit, and the skills you bring.',
    body_md: `## What this is

The **Saathi application** is the full submission to the SevaPremi Saathi Fellowship. It is the step *after* expressing interest on the landing page. Anyone can express interest; the application is what a SevaPremi mentor reviews to decide whether to invite you into the cohort.

## What we collect

- Your legal name as on Aadhaar, phone, email
- The last 4 digits of your Aadhaar number and a scan of your Aadhaar card
- A recent photo (this becomes your public Saathi photo if approved)
- A 60-90 second video intro hosted on Google Drive, YouTube, Vimeo, or Loom — paste the public link
- The duration you can commit (1-6 months) and hours per week (5-50)
- Your top skills (up to 10)
- Your locality and a short paragraph on why you want to do this work

## What happens next

A SevaPremi mentor reviews your application. If approved, the mentor becomes your fellowship mentor and you receive an offer letter you can download from your dashboard. If not, we will share the reason. You can withdraw an application that is still under review.

## Related terms

- [Saathi](/help/saathi)
- [Saathi Fellowship](/help/saathi-fellowship)
- [Aadhaar handling](/help/aadhaar-handling)
- [Saathi mentor](/help/saathi-mentor)`,
    persona_tags: ['changeleader', 'activist', 'connector'],
    related_slugs: ['saathi', 'saathi-fellowship', 'aadhaar-handling', 'saathi-mentor'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'aadhaar-handling',
    locale: 'en',
    title: 'How SevaPremi handles your Aadhaar',
    summary_md:
      'We collect the last 4 digits of your Aadhaar and a scan of the card. The scan is stored in a private bucket; only the SevaPremi mentor reviewing your application and a senior admin can see it.',
    body_md: `## What we store

When you apply to the Saathi Fellowship we ask for:

- The **last 4 digits** of your Aadhaar number (we use this to match the scan)
- A **scanned image or PDF** of your Aadhaar card (PDF / JPG / PNG, up to 5 MB)

We do **not** ask you to type your full 12-digit Aadhaar number. The full number is on the card you upload.

## Where it lives

- The card scan is stored in a **private** Supabase Storage bucket called \`private-evidence\`. It is never public; access is gated by row-level security.
- Only the **mentor reviewing your application** and a SevaPremi senior admin can request a signed URL for the scan. Every such read is logged.
- The scan is **not** displayed in the admin queue thumbnail. A mentor must explicitly click through to view it, which produces an audit-log entry.

## Why we collect it

To verify identity at the time we make a fellowship offer. Saathis are public stewards of the platform in a locality; the offer letter and the eventual completion certificate carry the legal name from your Aadhaar.

## What we do not do

We do **not** run Aadhaar e-KYC, e-verify, or share any of this with third parties. There is no UIDAI integration. The scan is reference material for our mentor, not an authentication credential.

## Your rights

If your application is rejected or withdrawn, you may write to us asking for the scan to be deleted; we will confirm deletion in writing. Approved applications keep the scan as part of the fellowship record for the duration of the term.

## Related terms

- [Saathi application](/help/saathi-application)
- [Saathi mentor](/help/saathi-mentor)`,
    persona_tags: ['changeleader', 'activist', 'connector'],
    related_slugs: ['saathi-application', 'saathi-mentor'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'saathi-offer-letter',
    locale: 'en',
    title: 'What is the Saathi offer letter?',
    summary_md:
      'A digitally generated PDF you receive on approval into the Saathi Fellowship. It states the duration, hours, and mentor — and is explicitly a fellowship, not employment.',
    body_md: `## What it is

The **Saathi offer letter** is a PDF generated automatically when your application is approved by a SevaPremi mentor. It appears in your dashboard as a download.

## What it says

- Your legal name (as on Aadhaar) and the locality you proposed
- The approved duration (months) and hours per week
- The name of your fellowship mentor
- The completion criteria — hours, deliverables, what gets you to a certificate
- The Charter alignment, anti-MLM, and political-neutrality clauses
- Signed by Ajay Sanghani, Founder of 10xGrowth (the legal entity behind the SevaPremi brand)

## Important — this is a fellowship, not employment

The offer letter is **not** an employment letter. The Saathi Fellowship is academic-fellowship-shaped (think Rhodes / Fulbright / YIF, not job offer):

- No salary. A fellowship stipend tied to verified outcomes.
- No employment contract. Either side can end the fellowship without penalty.
- No reporting hierarchy. Your mentor is a guide, not a manager.

## Brand and legal entity

SevaPremi is a brand of 10xGrowth, a registered proprietorship. Every offer letter and certificate carries that attribution at the foot.

## Related terms

- [Saathi application](/help/saathi-application)
- [Saathi mentor](/help/saathi-mentor)
- [Saathi certificate](/help/saathi-certificate)
- [Saathi Fellowship](/help/saathi-fellowship)`,
    persona_tags: ['changeleader', 'activist', 'connector'],
    related_slugs: [
      'saathi-application',
      'saathi-mentor',
      'saathi-certificate',
      'saathi-fellowship',
    ],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'saathi-mentor',
    locale: 'en',
    title: 'What is a Saathi mentor?',
    summary_md:
      'The SevaPremi person who approves your application becomes your fellowship mentor. Same person reviews your completion request and signs the certificate.',
    body_md: `## What this is

A **Saathi mentor** is the SevaPremi admin (a \`saathi_admin\` role-holder) who approves your application. By design, the approver becomes the mentor — the relationship is single-mentor, not committee.

## What they do

- Review your application end to end (documents, video, story, fit with the locality)
- Approve or reject — and if rejecting, share the reason
- Stay with you through the fellowship as the named mentor
- Review your completion request when you are done — and approve the certificate, or send it back if more work is needed

## What they do not do

- Manage your day-to-day work; you are independent in your locality
- Hold your fellowship hostage; if there is a serious mismatch, a senior admin can reassign

## Why one mentor, not a panel

A panel diffuses accountability. A single named mentor means there is one person whose name goes on your offer letter and certificate, and whose decisions you can trace.

## Related terms

- [Saathi application](/help/saathi-application)
- [Saathi offer letter](/help/saathi-offer-letter)
- [Saathi certificate](/help/saathi-certificate)`,
    persona_tags: ['changeleader', 'activist', 'expert'],
    related_slugs: ['saathi-application', 'saathi-offer-letter', 'saathi-certificate'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'saathi-certificate',
    locale: 'en',
    title: 'What is the Saathi completion certificate?',
    summary_md:
      'A PDF certificate you receive when your fellowship is complete and your mentor signs off. Each certificate has a public verification URL.',
    body_md: `## What it is

The **Saathi completion certificate** is a PDF generated when your mentor approves your completion request. It appears in your dashboard as a download.

## What it says

- Your legal name and locality
- The duration you served and total hours logged
- The name of your mentor
- A unique certificate ID (e.g. \`SP-2026-A4F2C9\`) and a QR code that links to a public verification page

## Public verification

Anyone with the certificate ID — a future employer, a stakeholder you partner with — can visit \`/verify/saathi/<id>\` to see a public verification card showing the same fields. There is no login required to verify; the certificate ID is the bearer.

## Why we ship a certificate

A Saathi who has been through the fellowship has built a public, evidence-bearing track record. The certificate is the durable artefact of that track record — verifiable by anyone, not gated behind SevaPremi's site.

## Tamper detection

Each certificate PDF is hashed (SHA-256) at generation time. The hash is stored in the database. If someone alters the PDF and tries to pass it off as authentic, the hash will not match.

## Related terms

- [Saathi offer letter](/help/saathi-offer-letter)
- [Saathi completion](/help/saathi-completion)
- [Saathi mentor](/help/saathi-mentor)`,
    persona_tags: ['changeleader', 'activist', 'connector'],
    related_slugs: ['saathi-offer-letter', 'saathi-completion', 'saathi-mentor'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'saathi-completion',
    locale: 'en',
    title: 'When does the Saathi Fellowship end?',
    summary_md:
      'The fellowship ends when the term you were approved for is up — and your mentor confirms the work is complete. You request completion from your dashboard.',
    body_md: `## How completion works

When you are ready — typically near the end of your approved term — you click "Request completion" on your dashboard. You enter the total hours you logged. Your **mentor** then reviews and either approves the completion (the certificate is generated) or sends it back to you with feedback.

## What "complete" means

- You served your approved duration (1-12 months, set when you were approved)
- Your hours logged are at or above the target your mentor agreed to
- Your mentor has seen enough evidence — verified problems, anchored missions, trained apprentices — to certify that the fellowship has produced the outcomes a Saathi is supposed to produce

## What if I don't finish

- You can withdraw at any point during the fellowship without penalty.
- If your term expires before you complete, your dashboard moves to "expired". You can apply again for a fresh term in a future cohort.
- "Saathi Care" is real — burnout-declared pauses do not lose status.

## After completion

You become an authorised Saathi for your area. The certificate is yours forever (and publicly verifiable). The path forward is the ladder — Senior Saathi → Anchor → Regional Anchor → Steward — each rung merit-earned.

## Related terms

- [Saathi certificate](/help/saathi-certificate)
- [Saathi mentor](/help/saathi-mentor)
- [Saathi Fellowship](/help/saathi-fellowship)`,
    persona_tags: ['changeleader', 'activist', 'connector'],
    related_slugs: ['saathi-certificate', 'saathi-mentor', 'saathi-fellowship'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'mission-circle',
    locale: 'en',
    title: 'What is a Mission Circle?',
    summary_md:
      'A Mission Circle is a small group (up to 3 Changeleaders) anchored to one verified Solution Blueprint, organising real work through subprojects across one or more localities.',
    body_md: `## Definition

A **Mission Circle** is the structured execution layer of SevaPremi. A circle is formed by up to three **Changeleaders** working together, anchored to one verified **Solution Blueprint**, and organised into subprojects — Research, Funding, Events, Promotion, Outreach, Advocacy, and Monitoring. A circle picks one or more localities, invites stakeholders, tracks milestones, logs obstacles, and reports outcomes in public.

> Earlier SevaPremi documents used the phrase *Action Circle* for the same idea. The platform has converged on **Mission Circle**. Treat the two as the same thing; new work uses the canonical term.

## Why it matters

Problems do not solve themselves; ideas do not turn into action without structure. The circle is what converts a verified solution into a coordinated effort — with named owners, milestones, evidence, and a public trail of who did what. Without circles, SevaPremi would be a directory; with them, it is a problem-resolution system.

## How a circle is born

1. A problem accrues community signals (Like, Verify, Save, Share) and one or more expert endorsements (Validate, Verify-Local, Amplify).
2. A Solution Blueprint is selected — either authored fresh by an expert or cloned from a successful mission elsewhere.
3. A Changeleader proposes a circle, anchors it to that Blueprint, and chooses up to two co-leaders.
4. Subprojects are opened for the disciplines the work needs (Research, Funding, Events, Promotion, Outreach, Advocacy, Monitoring).
5. Stakeholders, volunteers, and donors are invited per subproject.
6. Milestones are tracked at circle level or per subproject; obstacles are logged the moment they surface.

## What appears on a circle page

- The anchoring Solution Blueprint and the original Problem.
- The Changeleaders and co-leaders (limit 3).
- Active subprojects and their leads.
- Milestone status and obstacle log.
- Stakeholders engaged.
- Quantified impact metrics as outcomes are recorded.
- An interim or final Success/Failure story.

## Phase note

Mission Circles ship in **Phase 3**. Until then, the homepage and other surfaces reference the term so visitors can plan ahead — and so the Changeleaders we want to attract recognise themselves on the platform.

## Related terms

- [Solution Blueprint](/help/solution)
- [Saathi](/help/saathi)
- [Problem](/help/problem)
- [Stakeholder](/help/stakeholder)`,
    persona_tags: ['changeleader', 'activist', 'expert', 'donor', 'connector'],
    related_slugs: ['solution', 'saathi', 'problem', 'stakeholder'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'local-circle',
    locale: 'en',
    title: 'What is a Local Circle?',
    summary_md:
      'A Local Circle is a themed neighbourhood group — reading, potluck, fitness, meditation and more — where residents meet on a regular cadence, build trust, and look out for their area together.',
    body_md: `## Definition

A **Local Circle** is a themed neighbourhood group on SevaPremi. Neighbours with a shared interest — a Reading Circle, a Potluck Circle, a Morning Fitness Circle, a Meditation Circle and more — join a circle near them, meet on a regular cadence, and get to know the people on their street.

> A Local Circle is not a Mission Circle. A [Mission Circle](/help/mission-circle) is a structured unit that resolves one specific Problem. A Local Circle is the everyday relationship layer beneath it — neighbours who already know and trust each other notice problems sooner and form Mission Circles faster.

## Why it matters

Civic action runs on trust, and trust grows from ordinary contact. People who share a chai, a walk, or a book are far likelier to spot a problem together and act on it. Local Circles build that fabric on purpose: a low-stakes, recurring reason to gather, so the harder work of improving a neighbourhood has a community to stand on.

## How a Local Circle works

1. A host opens a circle from a fixed catalogue of themes, anchored to one [Locality](/help/locality).
2. Neighbours browse circles near them and join the ones that fit.
3. The circle meets on a cadence — weekly, fortnightly, monthly, or ongoing.
4. Members post updates and organise meetups for the circle or the wider neighbourhood.

## Phase note

Local Circles are part of an upcoming SevaPremi phase. The /circles page previews the themes and localities so residents can plan ahead; joining and hosting open when the feature ships.

## Related terms

- [Mission Circle](/help/mission-circle)
- [Locality](/help/locality)
- [Problem](/help/problem)`,
    persona_tags: ['citizen', 'connector', 'activist', 'beneficiary'],
    related_slugs: ['mission-circle', 'locality', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'event',
    locale: 'en',
    title: 'What is a Sneh Milan?',
    summary_md:
      'A Sneh Milan is a SevaPremi meetup — a potluck, open mic, clean-up drive, study circle, devotional evening — independent of any Mission Circle, RSVP-able by anyone.',
    body_md: `## Definition

A **Sneh Milan** is a SevaPremi meetup — a real-world gathering open to neighbours. *Seva* means service, *Milan* means meeting; together it names the everyday civic get-togethers the platform makes easier to find. Potlucks, open mics, clean-up drives, study circles, devotional evenings, weekend trips: anything where people show up in person around a shared interest or cause. Sneh Milans are first-class on the platform with their own [/milan-events](/milan-events) directory.

> Sneh Milans are independent. One MAY be linked to a [Mission Circle](/help/mission-circle) or a [Local Circle](/help/local-circle), but most stand alone. Anyone can RSVP, and any signed-in user can host one.

## What you can do

- **Browse upcoming Sneh Milans** in your locality at [/milan-events](/milan-events).
- **RSVP** in one click on any public Sneh Milan — it's free, no ticket.
- **Host your own** once host tooling ships (next chunk).

## Why it matters

Civic momentum needs ordinary contact. People who share a chai, a walk, or an evening are far likelier to spot a problem together and act on it. Sneh Milans are the lightweight, low-stakes gatherings that build that fabric — separate from the structured execution work of Mission Circles, but feeding it.

## RSVP basics

RSVP'ing tells the host you're coming and bumps the "going" count on the Sneh Milan page. You can cancel an RSVP at any time before it starts. RSVPs to a \`members_only\` Sneh Milan are visible only to the host until circle membership ships.

## Related terms

- [Mission Circle](/help/mission-circle)
- [Local Circle](/help/local-circle)
- [Locality](/help/locality)`,
    persona_tags: ['citizen', 'connector', 'activist', 'beneficiary'],
    related_slugs: ['mission-circle', 'local-circle', 'locality'],
    video_url: null,
    published_at: publishedAt,
  },
  // -------------------------------------------------------------------------
  // P2.0/homepage-v3: TrustStrip CTA destination articles.
  // These stubs satisfy CLAUDE.md hard rule 12 so the TrustStrip CTA links
  // point to real help pages. Editorial will expand the body over time.
  // -------------------------------------------------------------------------
  {
    slug: 'non-custody',
    locale: 'en',
    title: 'SevaPremi does not hold donated funds',
    summary_md:
      'SevaPremi is a discovery and trust platform, not a custodian. Donations go from donor to NGO directly; SevaPremi records the referral but never holds the money.',
    body_md: `## The non-custody principle

SevaPremi is a **discovery and trust platform**. When a donor decides to fund a civic mission, the money travels directly from the donor to the receiving NGO or partner organisation. SevaPremi does not hold, process, route, or deduct from donated funds at any point.

## Why this matters

Non-custody removes a category of risk for donors and communities:

- **No float risk.** SevaPremi cannot lose, misappropriate, or delay your donation.
- **Full transparency.** The donation record on SevaPremi shows the referral — who pledged, which mission, and which NGO received. It does not show the bank transaction.
- **NGO accountability remains intact.** The receiving NGO's own financial controls, FCRA compliance, and audit trail are unaffected by SevaPremi's involvement.

## How referrals work

When a donor uses a mission's funding CTA, SevaPremi creates a \`donation_referral\` record: mission, donor (optional anonymisation), amount pledged, and the receiving NGO. The donor then completes payment through the NGO's own channel — bank transfer, Razorpay, GivingTuesday, or whichever method the NGO supports. The referral stays on SevaPremi as part of the public impact record.

## SevaPremi's own membership revenue

SevaPremi's \`wallets\` and \`transactions\` tables track SevaPremi's own membership fee revenue — not donated funds. That distinction is enforced in the database schema and reviewed in every PR that touches financial tables.

## Related terms

- [Donation Referral](/help/glossary#term-donation-referral)
- [Mission Circle](/help/mission-circle)
- [Stakeholder](/help/stakeholder)`,
    persona_tags: ['donor', 'citizen', 'changeleader', 'stakeholder'],
    related_slugs: ['mission-circle', 'stakeholder', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'ai-policy',
    locale: 'en',
    title: 'How SevaPremi uses AI — and what it never does alone',
    summary_md:
      'Every AI output on SevaPremi lands in a review queue. AI screens, classifies, and drafts — but humans accept, reject, or escalate before anything reaches a public page.',
    body_md: `## The core rule

SevaPremi's hard rule: **AI never silently writes.** Every suggestion generated by an AI model lands in the Editorial Inbox as a pending suggestion. A human editor must explicitly accept, reject, or escalate it before the output affects any domain table or public page.

## What AI does on SevaPremi

| Surface                    | What AI does                                                      |
| -------------------------- | ----------------------------------------------------------------- |
| Solution Blueprints         | Screens new submissions for spam and safety before human review   |
| Inspiration submissions    | Extracts metadata (source, creator, language, thumbnail) from URL |
| Locality Pulse             | Summarises weekly Problem activity for a locality                 |
| Charter classifier         | Scores new content for tone and alignment                         |
| Distress signals           | Flags possible crisis content for immediate editorial review      |
| Social Drafter             | Generates draft posts for the editorial team to approve           |

## What AI never does alone

- Publish content to a public page
- Insert or update rows in domain tables (enforced at the database via RLS; agent identity has no INSERT/UPDATE on domain tables)
- Accept or reject a Stakeholder claim
- Moderate or remove flagged content
- Grant or revoke authority badges
- Move a Problem to a new stage

## The audit trail

Every AI invocation is logged in \`ai_interactions\`. Every editorial decision in the inbox is logged in \`audit_log\` with the editor's identity and a timestamp. Nothing is anonymous, and nothing is irreversible — even a rejected suggestion stays in the log.

## Models in use

SevaPremi uses Anthropic's Claude family. Reasoning tasks use Opus; classification and summarisation use Haiku. Prompt caching is on for recurring prompts to reduce cost and latency. Model choices may change; the non-silent-write rule does not.

## Related terms

- [Editorial](/help/editorial)
- [Moderation](/help/moderation)
- [Editorial Inbox](/help/editorial-inbox)`,
    persona_tags: ['citizen', 'expert', 'stakeholder', 'researcher', 'donor'],
    related_slugs: ['editorial', 'moderation', 'editorial-inbox'],
    video_url: null,
    published_at: publishedAt,
  },
  // ─── P2.5 PR 2: Solution Blueprints directory + detail ──────────────────
  // Retired term. "Solution Template" was renamed to "Solution Blueprint" in
  // P3.12 (migration 20260622000001, ADR 014 Decision B). This slug is kept as
  // a pointer so old links and bookmarks still resolve — the seed can upsert
  // rows but never delete them. Canonical article: slug 'solution'.
  {
    slug: 'solution-template',
    locale: 'en',
    title: 'Solution Template (renamed to Solution Blueprint)',
    summary_md:
      '"Solution Template" was the earlier name for what SevaPremi now calls a Solution Blueprint. The concept is unchanged — only the name moved.',
    body_md: `## This term was renamed

What SevaPremi once called a **Solution Template** is now called a **[Solution Blueprint](/help/solution)**. Same concept, same fields, same review flow — only the name changed. If you have an older link, note, or screenshot that says "template", read it as "blueprint".

There is no separate "template" entity. A Solution Blueprint is the single reusable-methodology record in SevaPremi.

## Where to go next

- **[Solution Blueprint](/help/solution)** — the canonical explanation: what a Blueprint carries, who can author one, and how it gets verified
- **Action Circle** — the group that adopts a Blueprint and runs it in a Locality
- **[Inspiration](/help/inspiration)** — the proven example a Blueprint can grow from
- **[Verifier](/help/verifier)** — the role that signs off on Blueprints`,
    persona_tags: ['citizen', 'changeleader', 'expert', 'inspiration_curator', 'researcher'],
    related_slugs: ['solution', 'verifier', 'inspiration'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'applicable-categories',
    locale: 'en',
    title: 'Applicable categories on a Solution Blueprint',
    summary_md:
      'Applicable categories are the problem-domain tags that say which kinds of civic problems a Solution Blueprint addresses — e.g. sanitation, waste, water, education. They drive matching, filtering, and verifier scope.',
    body_md: `## What this is

When an author publishes a Solution Blueprint, they pick one or more **applicable categories** from SevaPremi's fixed problem-category vocabulary (sanitation, waste, water, health, education, transport, public safety, energy, housing, livelihood, environment, women safety, child welfare, governance, other).

These categories are not free-text tags. They're the same vocabulary used on every Problem in the platform.

## Why it matters

Applicable categories drive three things:

1. **Filtering on the Solution Blueprints directory.** A Changeleader looking for sanitation methodologies sees only Blueprints marked \`sanitation\`.
2. **Matching to Problems.** When a community member views a sanitation Problem, the platform can surface Blueprints whose applicable categories include \`sanitation\`.
3. **Verifier scope.** A verifier with \`scope_category = 'health'\` can sign off on health-applicable Blueprints, not civil-engineering ones. NULL scope means all categories.

## Choosing well

- Pick the *primary* category first — the one that's most central to the methodology
- Add secondary categories only if the Blueprint genuinely applies to them
- Don't overload — three categories is plenty for most Blueprints
- Use \`other\` only if no existing category fits, and propose a new category via feature requests

## Related terms

- [Solution Blueprint](/help/solution)
- [Verifier](/help/verifier)
- [Applies to localities of type](/help/applicable-locality-type)`,
    persona_tags: ['changeleader', 'expert', 'researcher'],
    related_slugs: ['solution', 'verifier', 'applicable-locality-type'],
    video_url: null,
    published_at: publishedAt,
  },
  // ─── P2.5 PR 3: Inspiration → Template prefill flow ────────────────────
  {
    slug: 'inspiration-to-template',
    locale: 'en',
    title: 'From Inspiration to Solution Blueprint',
    summary_md:
      'The bridge between watching something proven elsewhere and turning it into a reusable methodology for India. This is how an Inspiration becomes a Solution Blueprint that any Mission Circle can adopt.',
    body_md: `## The path

SevaPremi separates the *example* from the *methodology* from the *execution*.

1. **Inspiration** — a proven civic action somewhere in the world, captured as a single post with a source URL and verified context.
2. **Solution Blueprint** — the abstracted *how*, decoupled from the specific people and locality of the inspiration. Reusable across India.
3. **Mission Circle** — a specific group (up to three Changeleaders) executing the Blueprint in a specific locality.

Decoupling these layers means a great idea from Bengaluru can power missions in Auroville, Bir, and Patdi simultaneously, with each Circle customising for local context.

## How the bridge works

On an Inspiration detail page, anyone with a SevaPremi account can click **"Build Solution Blueprint from this"**. This opens \`/solution-blueprints/new?from_inspiration=<content_id>\` with the form pre-populated:

- The Blueprint's \`inspired_by_content_id\` links back to the source Inspiration
- Applicable categories and locality types are pre-filled from the Inspiration (you can edit)
- A short summary references the Inspiration as the source

You then write the methodology yourself — the inspiration is the *what*, you supply the *how*.

## What gets preserved

- The link back to the source Inspiration is permanent (the Inspiration detail page shows "Blueprints inspired by this" once any are verified)
- Categories and locality types you inherit from the Inspiration are *suggestions*, not constraints — adjust them to match your methodology's actual scope
- Verification is independent — the source Inspiration being verified doesn't auto-verify your Blueprint; a verifier still reviews your methodology

## Why we don't auto-generate the Blueprint

AI screening checks Blueprints for spam and similarity, but it does not write the methodology. The methodology is your contribution as the author — it's what makes a Blueprint worth adopting. SevaPremi's hard rule: AI never silently writes.

## Related terms

- [Inspiration](/help/inspiration)
- [Solution Blueprint](/help/solution)
- [Mission Circle](/help/mission-circle)`,
    persona_tags: ['inspiration_curator', 'changeleader', 'expert'],
    related_slugs: ['inspiration', 'solution', 'mission-circle'],
    video_url: null,
    published_at: publishedAt,
  },
  // ─── P2.5 PR 4: Verifier role + queue ──────────────────────────────────
  {
    slug: 'verifier',
    locale: 'en',
    title: 'Who is a Verifier?',
    summary_md:
      'A Verifier is a credentialed contributor authorised to approve or reject Solution Blueprints in a specific domain. The role is granted by editorial; scope is set to a single problem category (or left null for all categories).',
    body_md: `## What the role does

A **Verifier** reviews Solution Blueprints that authors have submitted for review and decides whether the methodology is sound enough to be public. Verifiers can:

- Approve a Blueprint — moves \`workflow_state\` to \`active\` and publishes it in the public directory
- Reject a Blueprint — moves \`workflow_state\` to \`rejected\` with editorial-style notes; the author can revise and resubmit

Verifiers do NOT:

- Edit the content of Blueprints (only the author edits)
- Adopt a Blueprint into a Mission Circle (that's a Changeleader's role; P3.0)
- Grant or revoke other Verifier roles (only editorial / super_admin do that)

## How the role is granted

Editorial grants the verifier role by inserting a row in \`moderator_roles\`:

\`\`\`sql
insert into moderator_roles (user_id, role, scope_category, granted_by, granted_at)
values ('<verifier_user_id>', 'verifier', 'health', '<editorial_user_id>', now());
\`\`\`

The \`scope_category\` field is critical:

- **Null scope** → the verifier can approve Blueprints with any applicable category. Use sparingly; the platform leans toward domain-scoped trust.
- **Specific scope** (e.g. \`'health'\`, \`'sanitation'\`) → the verifier can approve only Blueprints whose \`applicable_categories\` array includes that category. A health-domain verifier doesn't auto-approve civic-engineering work, and vice versa.

Scope alignment with credentials matters. A \`verified_doctor\` in P3.0+ would naturally also receive \`verifier\` role scoped to \`health\` and \`child_welfare\`. The two roles are independent today but converge as Authority Badges ship.

## Why this is a separate role from editorial

Editorial holds an override: a content_admin or super_admin can approve any Blueprint. Verifiers are the *expert* layer — people who know a domain deeply but are not necessarily SevaPremi staff. Decoupling them lets the platform scale verification beyond editorial bandwidth.

## What happens at the database

Every transition (approve/reject) creates an \`audit_log\` row with the verifier's user ID, the Blueprint's content_id, and the decision payload. The status-transition trigger enforces that only legal moves are made and auto-stamps \`verified_at\` / \`rejected_at\`.

## Related terms

- [Solution Blueprint](/help/solution)
- [Verification queue](/help/verification-queue)
- [Applicable categories](/help/applicable-categories)`,
    persona_tags: ['expert', 'changeleader'],
    related_slugs: ['solution', 'verification-queue', 'applicable-categories'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'verification-queue',
    locale: 'en',
    title: 'How the Verification Queue works',
    summary_md:
      'A simple inbox of Solution Blueprints waiting to be reviewed. Verifiers and editorial see what was submitted, in what order, and approve or reject with notes.',
    body_md: `## Where it lives

The Verification Queue is at \`/[locale]/admin/verification-queue\`. Access is gated by role: only verifiers, editorial, and super_admin see the page. Everyone else is redirected to the home page.

## What you see

Each row in the queue is a Solution Blueprint with \`workflow_state\` = \`in_review\`. Rows are sorted oldest-submitted-first, so the queue self-prioritises by age — the Blueprints that have been waiting longest surface at the top.

Each row shows:

- Title of the Blueprint (clickable through to the full detail page)
- Date submitted for review
- First paragraph of the summary
- Applicable problem categories and locality types as pill chips
- Approve and Reject buttons

You can filter by problem category if you only want to review Blueprints in your domain.

## The decision

Click **Approve** to move the Blueprint to \`active\`. The Blueprint appears in the public directory within seconds and Mission Circles can adopt it. Notes are optional on approval — useful for thanking the author or flagging a small caveat.

Click **Reject** to move the Blueprint to \`rejected\`. Notes are *required* on rejection — your feedback is what the author uses to revise and resubmit. Be specific and actionable; a vague "needs more detail" doesn't help.

## What happens behind the scenes

- The action server-side calls a SECURITY DEFINER RPC that re-checks your role against \`moderator_roles\` before flipping the status.
- The database trigger ensures the move is legal (\`in_review → verified\` or \`in_review → rejected\`; nothing else from \`in_review\`).
- An \`audit_log\` row records who acted, when, and on which Blueprint.
- A PostHog event fires for product analytics.

## Editorial override

If you're editorial (content_admin / super_admin), the queue shows every in-review Blueprint across all categories — domain scope doesn't bind you. Use the override sparingly; the platform's trust model assumes domain experts approve domain Blueprints.

## Related terms

- [Verifier](/help/verifier)
- [Solution Blueprint](/help/solution)
- [Editorial](/help/editorial)`,
    persona_tags: ['expert', 'changeleader'],
    related_slugs: ['verifier', 'solution', 'editorial'],
    video_url: null,
    published_at: publishedAt,
  },
  // ─── P2.12 Homepage v3: Solver help article ────────────────────────────
  {
    slug: 'solver',
    locale: 'en',
    title: 'Who or what is a Solver?',
    summary_md:
      'A Solver is any verified stakeholder — an NGO, government body, RWA, school, corporate, media outlet, family, or individual — who has the capacity to help resolve civic problems in a locality.',
    body_md: `## Definition

A **Solver** on SevaPremi is a verified stakeholder that has been confirmed as a real entity with the stated mandate, contact, or operational presence. The term covers a wide spectrum: a national NGO running disaster relief, a ward-level RWA maintaining a park, a government body responsible for water supply, a school running community health camps, a corporate CSR team funding infrastructure, a media outlet amplifying local stories, a family hosting a community kitchen, or an individual driving a sustained civic effort alone.

## Why the word "Solver"

SevaPremi's north-star flow ends at an outcome, not a report. The word Solver is deliberate: it foregrounds what the platform is tracking — not just who is present in a locality, but who has the intent and capacity to move a Problem forward. Not every stakeholder is a Solver yet. Verification is the signal that they are ready to engage with the community.

## What verification means

A stakeholder is marked verified once editorial or a designated verifier has confirmed the basic facts: name, role, contact, and operational scope. Verification does not mean SevaPremi endorses the Solver's work quality or outcomes. It means the entity is real, reachable, and has agreed to be listed as a potential point of contact for community-reported problems in their domain.

## Solver roles

Solvers are categorised by role: Government Body, NGO / Trust, RWA / Residents, School or College, Corporate, Media, Family, Individual, and Other. Role affects which problems the platform surfaces to a Solver, the badge colour on their profile, and the default CTA text shown to citizens who find them.

## How to engage with a Solver

If you are a citizen, you can view a Solver's profile to understand their mandate and linked problems. You can follow a Solver to receive updates on missions they join. If you are a Changeleader, you can invite a Solver to join a Mission Circle as a stakeholder, providing the accountability layer that transforms a community effort into a tracked resolution.

## Related terms

- [Stakeholder](/help/stakeholder)
- [Solution Blueprint](/help/solution)
- [Problem](/help/problem)
- [Mission Circle](/help/mission-circle)`,
    persona_tags: ['citizen', 'activist', 'changeleader', 'donor', 'expert', 'stakeholder'],
    related_slugs: ['stakeholder', 'solution', 'problem'],
    video_url: null,
    published_at: publishedAt,
  },
  // ─── P2.21 Stories index: success-story / failure-story article ────────
  {
    slug: 'success-story',
    locale: 'en',
    title: 'What is a Story on SevaPremi?',
    summary_md:
      'A Story is the retrospective on a mission — what happened, who showed up, what changed, what stalled. Both successes and abandoned attempts are captured because both shape the next attempt.',
    body_md: `## Definition

A **Story** on SevaPremi closes the loop on a mission. It is the human-readable record of what a Mission Circle (or a less-formal community effort) actually accomplished — or where it got stuck. Three outcomes are captured: **success**, **in-progress**, and **abandoned**.

## Why we keep failure stories

Civic platforms typically publish only successes. SevaPremi captures abandoned attempts too because they teach the next locality what to watch for: a permit that never came through, a stakeholder who never replied, a community split on the plan. Documenting failure is how the Solution Blueprint improves.

## Outcome chips

Every story carries an outcome chip:

- **Success** — the problem was resolved or measurably reduced, and the community considers the mission closed.
- **In progress** — the mission is still active, but enough has happened to be worth narrating.
- **Abandoned** — the effort stopped. The story explains what tripped it up; the next attempt benefits from that documentation.

## How stories feed the system

Stories link back to the Problem(s) they addressed, the Solution Blueprint(s) adopted, and the Mission Circle(s) that ran them. Editorial converts narrative into structured outcomes (people served, infrastructure built, hours volunteered) that feed the Trust Engine.

## Related terms

- [Problem](/help/problem)
- [Solution Blueprint](/help/solution)
- [Mission Circle](/help/mission-circle)
- [Editorial](/help/editorial)`,
    persona_tags: [
      'citizen',
      'activist',
      'changeleader',
      'donor',
      'researcher',
      'inspiration_curator',
    ],
    related_slugs: ['problem', 'solution', 'editorial'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'saathi-level',
    locale: 'en',
    title: 'SevaSaathi Level — what the badges mean',
    summary_md:
      'Each SevaSaathi carries a level badge — Trainee, Saathi, Senior Saathi, or Mentor — granted manually by editorial to reflect depth of contribution. Levels are read-only in the app.',
    body_md: `## What is the SevaSaathi level ladder?

Every individual account on SevaPremi is a **SevaSaathi**. The level ladder — **Trainee → Saathi → Senior Saathi → Mentor** — recognises the depth and quality of a member's contributions over time. It is displayed as a badge on your profile and on directory cards.

## How levels are granted

Levels are **manually granted** by editorial and the SevaPremi team. There is no automatic computation. Criteria include:

- Consistent, high-quality problem reporting or verification
- Leading or meaningfully contributing to Mission Circles
- Volunteering as a Saathi (the internal training programme)
- Mentoring newer members
- Demonstrating trust across multiple interaction types

## What each level means

| Level | Meaning |
|---|---|
| **Trainee** | Every new SevaSaathi starts here. Exploring and building habits. |
| **Saathi** | Demonstrated consistent civic contribution. Recognisable by the community. |
| **Senior Saathi** | Deep, sustained contribution — often leading missions or verifying solutions. |
| **Mentor** | Guides others; trusted to shape how the platform is used in their locality. |

## What the level does *not* change

Level does not gate any feature. Every SevaSaathi can report problems, join circles, and contribute regardless of level. It is a recognition marker, not a paywall.

## Related terms

- [SevaSaathi Persona](/help/persona-sevapremi)
- [Mission Circle](/help/mission-circle)
- [Authority Badge](/help/authority-badge)`,
    persona_tags: ['citizen', 'activist', 'changeleader', 'expert'],
    related_slugs: ['authority-badge', 'mission-circle'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'sevamentor',
    locale: 'en',
    title: 'What is a SevaMentor?',
    summary_md:
      'A SevaMentor is an experienced professional, educator, or practitioner who guides SevaPremi Saathis through flexible mentoring — one hour a month or a few hours a week.',
    body_md: `## Definition

A **SevaMentor** is an experienced professional, entrepreneur, educator, researcher, creator, community leader, or practitioner who guides SevaPremi Saathis on their journey of learning, leadership, and community impact. SevaMentors are not expected to have all the answers — their role is to ask thoughtful questions, share experience, provide perspective, and encourage continuous learning.

## Why it matters in SevaPremi

Saathis grow faster when an experienced person is in their corner. A SevaMentor helps a Fellow turn ideas into action, navigate obstacles, develop practical skills, and build the confidence to lead. Mentorship is the human layer that complements the platform's trust and matching engines.

## How you take part

Engagement is flexible — answer questions occasionally, mentor a small group, or support mission projects. You can mentor one-to-one, run group sessions and workshops, give project feedback, or open your network. Most mentors give their time freely; an optional structured paid track is also available.

## Related terms

- [Become a SevaMentor](/be-a-seva-mentor)
- [What is a Saathi?](/help/saathi)
- [SevaPremi Saathi Fellowship](/help/saathi-fellowship)`,
    persona_tags: ['expert', 'changeleader', 'connector'],
    related_slugs: ['saathi', 'saathi-fellowship', 'start-expert'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'sevaguide',
    locale: 'en',
    title: 'SevaMentor tier: SevaGuide',
    summary_md:
      'SevaGuide is the lightest SevaMentor engagement tier — roughly one to two hours a month, answering questions and sharing insights.',
    body_md: `## Definition

**SevaGuide** is the lightest of the three SevaMentor engagement tiers. It suits busy people who want to help without a fixed weekly commitment — roughly **one to two hours a month**.

## What a SevaGuide does

- Answers questions and shares insights when Fellows reach out.
- Joins the occasional group session or peer learning circle.
- Offers perspective and encouragement rather than ongoing hands-on guidance.

## Adjust anytime

A SevaGuide can move up to SevaCoach or SevaAdvisor whenever their time allows — and back down again. You set the pace.

## Related terms

- [What is a SevaMentor?](/help/sevamentor)
- [Become a SevaMentor](/be-a-seva-mentor)`,
    persona_tags: ['expert', 'connector'],
    related_slugs: ['sevamentor', 'sevacoach', 'sevaadvisor'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'sevacoach',
    locale: 'en',
    title: 'SevaMentor tier: SevaCoach',
    summary_md:
      'SevaCoach is the middle SevaMentor engagement tier — roughly two to four hours a month, mentoring a small group of Fellows.',
    body_md: `## Definition

**SevaCoach** is the middle SevaMentor engagement tier — roughly **two to four hours a month**. It suits people who want a steady, ongoing relationship with a small set of Fellows.

## What a SevaCoach does

- Mentors a small group of Fellows over time.
- Joins planning and showcase sessions in the Fellowship rhythm.
- Helps Fellows set goals, stay accountable, and reflect on progress.

## Adjust anytime

Start as a SevaGuide and grow into a SevaCoach, or scale back when life gets busy. Involvement is always yours to adjust.

## Related terms

- [What is a SevaMentor?](/help/sevamentor)
- [Become a SevaMentor](/be-a-seva-mentor)`,
    persona_tags: ['expert', 'changeleader', 'connector'],
    related_slugs: ['sevamentor', 'sevaguide', 'sevaadvisor'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'sevaadvisor',
    locale: 'en',
    title: 'SevaMentor tier: SevaAdvisor',
    summary_md:
      'SevaAdvisor is the deepest SevaMentor engagement tier — four or more hours a month, supporting mission projects and building partnerships.',
    body_md: `## Definition

**SevaAdvisor** is the deepest SevaMentor engagement tier — **four or more hours a month**. It suits people ready to invest meaningfully in Fellows and their mission projects.

## What a SevaAdvisor does

- Supports mission projects from plan through to outcomes.
- Facilitates workshops and masterclasses for cohorts.
- Builds strategic partnerships and opens institutional doors.

## Adjust anytime

A SevaAdvisor can dial engagement up or down at any time. The tiers describe a starting point, not a contract.

## Related terms

- [What is a SevaMentor?](/help/sevamentor)
- [The Community Steward Challenge](/help/community-steward-challenge)`,
    persona_tags: ['expert', 'changeleader', 'connector'],
    related_slugs: ['sevamentor', 'sevacoach', 'community-steward-challenge'],
    video_url: null,
    published_at: publishedAt,
  },
  {
    slug: 'community-steward-challenge',
    locale: 'en',
    title: 'What is the Community Steward Challenge?',
    summary_md:
      'A prompt every SevaPremi Saathi Fellow takes on: "What would I do if I were responsible for improving the lives of 100,000 people in my locality?"',
    body_md: `## Definition

The **Community Steward Challenge** is the framing prompt at the heart of the SevaPremi Saathi Fellowship. Every Fellow is invited to imagine: *"What would I do if I were responsible for improving the lives of 100,000 people in my locality?"*

## Why it matters

The prompt shifts a Fellow from reporting single problems to thinking like a steward of a whole community — understanding systems, stakeholders, and trade-offs at scale. It turns civic energy into structured, measurable mission projects.

## How SevaMentors help

SevaMentors guide Fellows through the Challenge — helping them identify local challenges, understand stakeholder ecosystems, design mission projects, develop implementation plans, and measure outcomes and impact.

## Related terms

- [SevaPremi Saathi Fellowship](/help/saathi-fellowship)
- [What is a Saathi?](/help/saathi)
- [What is a SevaMentor?](/help/sevamentor)`,
    persona_tags: ['changeleader', 'expert', 'connector'],
    related_slugs: ['saathi-fellowship', 'saathi', 'sevamentor'],
    video_url: null,
    published_at: publishedAt,
  },
];

async function main() {
  const sql = postgres(process.env.DATABASE_URL!);

  try {
    let count = 0;

    for (const a of ARTICLES) {
      await sql`
        insert into help_articles (
          slug, locale, title, summary_md, body_md,
          persona_tags, related_slugs, video_url, published_at
        ) values (
          ${a.slug}, ${a.locale}, ${a.title}, ${a.summary_md}, ${a.body_md},
          ${sql.array(a.persona_tags, 1009)}, ${sql.array(a.related_slugs, 1009)},
          ${a.video_url}, ${a.published_at}
        )
        on conflict (slug, locale) do update set
          body_md = excluded.body_md,
          title = excluded.title,
          summary_md = excluded.summary_md,
          persona_tags = excluded.persona_tags,
          related_slugs = excluded.related_slugs,
          video_url = excluded.video_url
      `;
      count++;
      console.info(`[seed] help_article upserted: ${a.slug} (${a.locale})`);
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';

    await sql`
      insert into seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${count})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });

    let gitSha: string;
    try {
      gitSha = execSync('git rev-parse HEAD', { cwd: process.cwd(), encoding: 'utf-8' }).trim();
      if (!/^[0-9a-f]{7,}$/.test(gitSha)) {
        throw new Error(`Invalid git SHA format: ${gitSha}`);
      }
    } catch (err) {
      console.error(
        `[seed] Failed to resolve git SHA: ${err instanceof Error ? err.message : String(err)}`,
      );
      throw new Error(
        'Cannot write seed manifest without valid git SHA. Ensure you are in a git repository.',
      );
    }

    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    const manifestPath = path.join(manifestDir, `help-articles.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        { seed: SEED_NAME, env, gitSha, rowCount: count, ranAt: new Date().toISOString() },
        null,
        2,
      ),
    );

    console.info(`[seed] ${SEED_NAME} complete - ${count} articles. Manifest: ${manifestPath}`);
    await sql.end();
  } catch (err) {
    await sql.end();
    throw err;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
