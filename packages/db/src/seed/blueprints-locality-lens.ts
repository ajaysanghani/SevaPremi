/**
 * Seed 5 editorial Solution Blueprints written to two cross-cutting frameworks
 * the rest of the library does not yet apply (P4.16):
 *
 *   1. Settlement lens  — every blueprint states what changes across the
 *      platform's own settlementScale vocabulary (Mega City → Village, five
 *      population bands as of P4.17 —
 *      packages/validators/src/location-classification.ts). One blueprint per
 *      problem with the adaptation inside it, NOT one blueprint per settlement:
 *      near-duplicate pages would cannibalise their own search results and
 *      triple the editing cost, and the locality belongs to the Action Circle
 *      that applies the blueprint, not to the blueprint.
 *   2. Six-actor ladder — each one answers what an individual, a family, a
 *      local community, an NGO, CSR and government can each do, in
 *      `roles-and-team`. Every rung is startable without waiting for the one
 *      above it.
 *
 * Fills the 9 free prose sections of BLUEPRINT_OUTLINE, matching
 * marketplace-demo.ts — the premium execution toolkits (playbooks / SOPs /
 * toolkits / assets) stay unfilled so the paid-tier story holds.
 *
 * Idempotent: every INSERT uses ON CONFLICT to refresh copy but never
 * duplicate. Deterministic UUIDs derive from array index, so NEVER REORDER
 * BLUEPRINTS — on an already-seeded DB a reorder cross-writes copy between
 * existing rows. Append new entries at the end only.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:blueprints-locality-lens        (Test)
 *   pnpm --filter @sevapremi/db seed:blueprints-locality-lens:live   (Live)
 *
 * Schema sources of truth:
 * - 20260523000005_v2_c4_content.sql (content + content_i18n + solution_blueprint_details)
 * - 20260622000002_p3_12_blueprint_sections.sql (+ 20260625000002 generalize)
 */

import postgres from 'postgres';
import {
  BLUEPRINT_OUTLINE,
  FACET_GROUPING_BY_SECTION,
  blueprintFacetRowsV1,
  facetRowsToMarkdown,
  type BlueprintFacetRowsV1,
  type FacetedSectionKey,
} from '@sevapremi/validators';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'blueprints-locality-lens-v1';

// Canonical editorial identity — same profile the other editorial seeds use.
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Fresh UUID namespace: e12… = editorial templates, d0c… = marketplace demo.
const blueprintId = (i: number) => `b1500000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`;

// Position is derived from the canonical outline, never hand-listed. It used
// to be a hardcoded map with a comment about not importing "app-layer
// constants" — but @sevapremi/validators is a shared package (pilot-
// geographies-v2 already imports from it), and the hardcoded copy meant that
// inserting a section mid-outline silently renumbered live rows. P4.17 did
// exactly that insertion, which is how the drift got noticed.
const SECTION_POSITIONS: Record<string, number> = Object.fromEntries(
  BLUEPRINT_OUTLINE.map((s, i) => [s.key, i]),
);

type Blueprint = {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  /** One orienting line rendered above the numbered steps. */
  stepsIntro: string;
  steps: string[];
  domains: string[];
  materials: string[];
  durationDays: number;
  costMin: number;
  costMax: number;
  volunteers: number;
  /** section_key → markdown body (the free prose sections). */
  sections: Record<string, string>;
  /**
   * P4.17 faceted sections. Authors write ROWS, never markdown — `body_md` is
   * generated from them at seed time, so the prose a reader sees and the data
   * the lens filters can never disagree. The grouping axis comes from
   * FACET_GROUPING_BY_SECTION, not from the blueprint, so a section reads the
   * same way on every page.
   */
  facets?: Partial<Record<FacetedSectionKey, BlueprintFacetRowsV1>>;
};

export const BLUEPRINTS: Blueprint[] = [
  // ===========================================================================
  // 1. Screen dependency — the flagship, worked age band by age band
  // ===========================================================================
  {
    slug: 'screen-dependency-reset',
    title: 'Screen Dependency Reset',
    tagline:
      'An age-by-age plan to pull a locality back from the phone — without pretending a ban will work',
    summary:
      'Cheap data reached Indian homes faster than any norm for using it, and the harm looks completely different at 4, at 15 and at 70 — which is why one rule for everybody fails. This blueprint works the problem age band by age band and settlement by settlement, and builds the thing bans always forget: something to do instead. It covers household media agreements, a school phone policy that survives a change of headmaster, peer-led adolescent circles, an evening play hour, and a written referral route for the few cases that need clinical help.',
    stepsIntro:
      'About 90 days from an honest baseline to a locality that has a working alternative, not just a rule:',
    steps: [
      'Measure before judging: a short anonymous survey of recreational screen minutes, sleep hours and “what would you do instead” across two schools and about 100 households. Without a baseline you cannot tell a real change from a good feeling.',
      'Agree the referral route before offering anything publicly — Tele-MANAS (14416, round the clock), iCall (9152987821, Mon–Sat 10am–8pm) or the District Mental Health Programme — and write down who calls whom when someone discloses distress, including after hours.',
      'Train 8–12 facilitators and adolescent peer educators over about 20 hours: the age-wise picture, screening flags, confidentiality, and the firm line that they never diagnose.',
      'Build the substitute before restricting anything — a lit, supervised evening play hour at a fixed time, plus a phone-free hour at the library, reading room or community hall.',
      'Take the school phone policy through the School Management Committee so it outlives the current headmaster, and run parent workshops that ask adults to sign the same agreement they are asking of their children.',
      'Write household media agreements door to door — co-written, never handed over — and set structured daily call windows for families with a migrated parent.',
      'Run weekly adolescent peer circles and a weekly elders’ session on digital literacy and misinformation; review counted attendance at month 4 and drop whatever nobody came to.',
    ],
    domains: ['mental-health', 'youth', 'education'],
    materials: [
      'Anonymous baseline survey forms (screen minutes + sleep hours)',
      'Facilitator and peer-educator training module (~20 hours)',
      'One-page family media agreement, printed in the local language',
      'Screening flag card and the written referral route',
      'Evening play-hour kit (balls, nets, chalk, two rechargeable floodlights)',
    ],
    durationDays: 90,
    costMin: 15000,
    costMax: 60000,
    volunteers: 8,
    sections: {
      'problem-understanding': `Cheap data arrived in Indian homes faster than any norm for using it. What follows is rarely clinical addiction — it is slow substitution, where the phone quietly takes the place of sleep, play, conversation and ordinary boredom. The harm looks different at every age, which is exactly why one blanket rule for the whole household fails.

- **0–5 years** — the "feeding screen": a phone propped up so a child will eat or stop crying. It costs the back-and-forth talk that builds language; the Indian Academy of Pediatrics advises no screen time below two years, setting aside video calls with family.
- **6–12 years** — games and short-video loops displace outdoor play and cut sleep; attention and marks slip, which drives more escape back into the phone.
- **13–18 years** — identity, social comparison, cyberbullying, unfiltered adult content, and real-money gaming, which since the 2025 ban on the sector and its advertising has moved to illegal offshore apps rather than disappearing. Bans at this age mostly buy secrecy and a friend’s borrowed handset.
- **19–25 years** — doomscrolling against job anxiety, plus trading apps and offshore real-money gaming that can convert a habit into debt.
- **26–45 years** — work bleeds into the night and parenting-by-screen becomes a guilty routine. This group sets the example every child in the house is copying.
- **60+ years** — the most ignored band: isolation feeds a forwarded-video loop that carries misinformation and, increasingly, fraud.

Who carries the cost first: young children losing language and sleep, adolescent girls facing the sharpest online harassment, and elders with no one to check a forward against.`,
      'vision-and-goals': `A locality where the phone is one of the things people do rather than the default thing — and where the alternatives (a lit playground, a library that is actually open, someone to talk to) exist, because willpower alone loses to a product engineered to hold attention.

Twelve-month goals for one ward, village or school catchment:

- 200+ households with a written, co-signed family media agreement
- An evening play hour running at least five days a week, with counted attendance rather than estimated
- Every school in the catchment operating a phone policy adopted by SMC resolution, not a verbal rule
- Median self-reported recreational screen time down 45 minutes among 13–18s, with sleep up by 30
- A named, working referral route to Tele-MANAS or the district programme, and at least one documented referral honoured end to end`,
      'solution-design': `Three principles carry the design. **Replace, don’t confiscate** — the phone is filling a real need, and removing it without a substitute moves use underground rather than ending it. **Change the environment, not the sermon** — a charging point outside the bedroom beats a lecture about discipline. **Adults first** — children copy what adults do, so any household rule that exempts parents is dead on arrival.

The adaptation by place size is its own section below, and so is the age-by-age participation ladder.`,
      'theory-of-change': `- **Inputs** — trained facilitators, a written referral route, a usable play space or library hour, and adults willing to go first
- **Activities** — household media agreements, a school phone policy, a daily play hour, adolescent peer circles, elders’ digital-literacy sessions
- **Outputs** — agreements signed, play-hour attendance, circles running, referrals made, policies formally adopted
- **Outcomes** — screen minutes fall and sleep rises; attention and attendance recover; adolescents report having someone to talk to; elders forward fewer scams
- **Impact** — the locality holds a norm rather than a rule, and the norm survives the next app

The chain breaks at the substitute. If the play hour, the library slot or the circle does not actually exist and run on schedule, everything else decays back to baseline within a term.`,
      beneficiaries: `- **Primary** — children under 5 whose language and sleep are still forming; 13–18s carrying the heaviest social-comparison load, adolescent girls most of all; and elders isolated enough that the phone is their only company
- **Secondary** — parents who get a rule they did not have to invent alone; teachers who get a policy with SMC backing instead of a daily argument; younger siblings who inherit a house where adults already model it

Participation is shaped early and honestly. Households co-write the agreement rather than receive it, adolescents are convened by trained peers rather than lectured at by adults, and nobody’s usage is ever read out in public. Elders are invited as participants, not as a problem to be fixed.`,
      'roles-and-team': `Every rung below can start without waiting for the one above it. That is the point — this blueprint has no gatekeeper.

### What one person can do

- Run a 7-day audit using the phone’s own Digital Wellbeing or Screen Time screen — measure before judging
- Switch to grayscale and kill every notification that is not a human being
- Charge the phone outside the bedroom; a ₹200 alarm clock ends the "but it’s my alarm" argument
- Hold one phone-free hour a day and put one real activity into it

### What a family can do

- Write a one-page media agreement together — screens off at meals, out of bedrooms at night, and for the first hour after waking — signed by the adults too
- Never use a phone to feed or settle a child under five; substitute a ritual, not another screen
- If a parent has migrated for work, fix a daily call window so the child has certainty instead of an open-ended handset
- Put one shared, phone-free activity in the week and defend it against everything

### What a local community can do

- Run an evening play hour on a maidan, park or closed street stretch — lit, supervised, and at the same time every day
- Declare a phone-free hour at the library, reading room, temple or community hall
- Convene adolescent peer circles, and a weekly elders’ session on digital literacy and spotting misinformation
- Report illegal real-money gaming apps still circulating locally — since the 2025 ban covers the sector and its advertising, this is now a complaint with somewhere to go rather than something to deplore
- Pass it formally: an RWA resolution or a gram sabha item makes the play hour a fixture rather than a favour

### What an NGO can do

- Train the peer educators and circle facilitators, and hold the confidentiality standard
- Run parent workshops at a scale no single school can, and carry the screening-and-referral pathway
- Keep the data honestly and publish it, including the parts that did not work

### What CSR can do

- Fund the boring recurring costs — a shared part-time counsellor, play-equipment upkeep, library restocking — not just a launch-day banner
- Sponsor device-free zones and employee-parent programmes; your workforce is the 26–45 band that sets every household’s example
- Underwrite screening tools and facilitator training rather than hardware

### What government can do

- Use anganwadi and ASHA touchpoints to carry the under-5 message where families already come
- Adopt the school phone policy by SMC resolution so it survives a transfer of headmaster
- Activate RKSK peer educators for the 13–18 band, and make Tele-MANAS (14416) locally known
- Allocate and light the play space and fund the library hours; the substitute is a public good

Convening all six is the Action Circle’s job: a lead who holds the calendar, a school liaison, a peer-circle coordinator, and one person who owns the referral route and nothing else.`,
      funding: `This is among the cheapest blueprints in the library, because most of it is convening rather than capex. A ward or village runs at ₹15,000–₹60,000 for the first year:

- **Facilitator and peer-educator training** — ₹8,000–₹20,000 for a cohort of 8–12
- **Play-hour kit** — balls, nets, chalk, rope and two rechargeable floodlights: ₹6,000–₹18,000
- **Library restocking or a reading corner** — ₹0–₹15,000 depending on what already exists
- **Printing** — agreements, screening cards, posters: ₹2,000–₹5,000

Where it comes from: panchayat or ward funds for lighting and play space, CSR for training and a shared counsellor, the school composite grant for in-school materials, and community contribution for the play kit. The one line worth protecting is a trained facilitator or shared counsellor retained for the full year — that is what turns a campaign into a service.`,
      'risks-and-mitigations': `- **Blanket ban, then secrecy** → bans move use to a friend’s handset or a café and end disclosure entirely; set times and places rather than prohibitions
- **Facilitators start diagnosing "addiction"** → they are not clinicians and must not label; screening flags exist to refer, never to name a condition
- **A distress disclosure with no route out** → agree the referral before the first circle: Tele-MANAS (14416) is round the clock, iCall (9152987821) runs Mon–Sat 10am–8pm, and the District Mental Health Programme keeps office hours — so name Tele-MANAS as the after-hours route rather than discovering the gap at 11pm. Anything involving self-harm leaves the circle immediately and goes clinical
- **"Screen safety" becomes a reason to restrict girls** → state at the outset that the aim is safer use, not less access, and watch for rules that somehow only apply to daughters
- **Parental spyware installed as the solution** → covert surveillance buys secrecy and destroys trust; agree any monitoring openly with the child or do not do it
- **Adults exempt themselves** → the agreement dies within a fortnight; if the parents will not sign it, do not start that household
- **An awareness lecture and nothing else** → a one-off assembly changes nothing measurable; if the play hour and the circles are not staffed, do not launch
- **Public shaming of a heavy user** → guarantees withdrawal; usage is never read out, posted or named`,
      milestones: `1. **Weeks 1–2** — baseline survey across two schools and about 100 households; anchor group convened
2. **Weeks 3–5** — 8–12 facilitators and peer educators trained; referral route written down and agreed before anything is offered publicly
3. **Weeks 4–6** — SMC takes up the school phone policy; RWA or gram sabha resolves the play hour and its lighting
4. **Week 6** — play hour and the library phone-free hour go live at fixed times; first 50 household agreements signed
5. **Weeks 7–14** — adolescent peer circles run weekly; parent workshops in each school; elders’ session starts
6. **Month 4** — first honest review with attendance counted rather than estimated; drop what nobody came to
7. **Month 6** — repeat the baseline survey and publish the comparison locally, including anything that got worse
8. **Month 12** — the policy is routine rather than a project, and this locality’s facilitators coach the next one`,
    },
    facets: {
      'settlement-adaptation': {
        v: 1,
        intro:
          'The problem is the same everywhere; the substitute you can actually build is not. What follows changes by how many people live around you.',
        rows: [
          {
            settlements: ['mega-city'],
            text: 'Both parents commute and safe outdoor space is scarce, but the institutions are real: an RWA can resolve a play hour into existence and most blocks already have a common area. Watch for the classic substitution of more coaching classes for screen hours — that is not restoration, it is the same problem with a better reputation.',
          },
          {
            settlements: ['mega-city', 'large-city'],
            text: 'Gaming cafés and coaching culture set the evening timetable, so negotiate café hours and coaching-institute schedules rather than only household rules.',
          },
          {
            settlements: ['large-city', 'small-city'],
            text: 'Parents are often less digitally fluent than their children, which makes supervision impossible in practice. Run parent digital-literacy nights first — a rule an adult cannot check is not a rule.',
          },
          {
            settlements: ['small-city', 'town'],
            text: 'First-generation smartphone households where the handset outran every norm the family had. The school, the library and a revived maidan do most of the work here.',
          },
          {
            settlements: ['town', 'village'],
            text: 'The phone is often shared and controlled by one adult, and girls’ access gets restricted in ways that push their use into secrecy rather than ending it. State early that the aim is safer use, not less access.',
          },
          {
            settlements: ['village'],
            text: 'Where a parent has migrated for work, the phone is the child’s only contact with them. A ban severs an attachment — structure the daily call window instead of removing the handset. Route decisions through the gram sabha and the School Management Committee.',
          },
          {
            settlements: ['village'],
            text: 'Connectivity is patchy, many children board at hostels, and elders are often alone. Anchor on the hostel’s own policy and time family sessions for when migrants return.',
          },
        ],
      },
      'age-participation': {
        v: 1,
        intro:
          'Screen harm looks different at 4, at 15 and at 70, so the same rule cannot serve all of them. Nobody here is only a rule-follower — every band has something to run.',
        rows: [
          {
            ages: ['kids'],
            actor: 'individual',
            text: 'Show up to the evening play hour and bring one friend who is not already coming',
          },
          {
            ages: ['kids'],
            actor: 'family',
            text: 'Help write the household media agreement rather than receive it — a child who sets a rule defends it',
          },
          {
            ages: ['kids'],
            actor: 'community',
            text: 'Run the phone-free reading hour’s attendance register; it is a real job and a nine-year-old does it well',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Train as a peer educator and run the weekly adolescent circle — peers change adolescent behaviour where adults cannot',
          },
          {
            ages: ['youth'],
            actor: 'individual',
            text: 'Do the 7-day audit on your own phone first using Digital Wellbeing or Screen Time, and share the number honestly at the first circle',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Coach the elders’ digital-literacy session — teaching a grandparent to spot a fake forward is the single best use of a teenager in this blueprint',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Referee and run the play hour so it survives without a paid organiser',
          },
          {
            ages: ['adults'],
            actor: 'family',
            text: 'Sign the media agreement yourself and go first — screens off at meals, out of bedrooms at night, and for the first hour after waking',
          },
          {
            ages: ['adults'],
            actor: 'family',
            text: 'Never use a phone to feed or settle a child under five; substitute a ritual, not another screen',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Take the school phone policy through the SMC so it outlives the current headmaster',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Own the referral route and nothing else — one named person who knows that Tele-MANAS (14416) is the after-hours number',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Supervise the evening play hour — presence is the whole job, and retired people can hold a daily slot that working parents cannot',
          },
          {
            ages: ['seniors'],
            actor: 'family',
            text: 'Carry the pre-smartphone evening: story hours, card games, gardening — the substitute this blueprint keeps asking for already exists in living memory',
          },
          {
            ages: ['seniors'],
            actor: 'individual',
            text: 'Attend the digital-literacy session as a learner; the 60+ band is the most targeted by misinformation and the least likely to ask',
          },
          {
            ages: ['adults', 'seniors'],
            actor: 'community',
            text: 'Report illegal real-money gaming apps still circulating locally — since the 2025 ban covers the sector and its advertising, this is a complaint with somewhere to go',
          },
        ],
      },
      'appropriate-technology': {
        v: 1,
        intro:
          'Nothing here needs a new device or a subscription. The test every tool has to pass: does it work on a ₹6,000 Android, does it keep working when the grant ends, and does it avoid harvesting a child’s data to solve a child’s problem?',
        rows: [
          {
            text: '**Digital Wellbeing (Android) / Screen Time (iOS)** — free, already installed, and the only measurement tool this blueprint needs. Start every audit here rather than buying anything',
          },
          {
            text: '**Grayscale mode** — free, built in, and the single highest-yield change available; it removes the colour reward loop that keeps a thumb scrolling',
          },
          {
            text: '**A ₹200 alarm clock** — ends the "but my phone is my alarm" argument permanently and gets the handset out of the bedroom. The cheapest intervention in the blueprint and among the most effective',
          },
          {
            text: '**Tele-MANAS (14416)** — free, government-run, round the clock, works from any phone including a feature phone. The referral backbone; no app, no data, no cost',
          },
          {
            text: '**Paper** — the household media agreement, the screening flag card and the attendance register all work better on paper. Signed paper on a wall is a commitment device that a shared app is not',
          },
          {
            text: '**Two rechargeable LED floodlights (₹3,000–₹8,000)** — the actual bottleneck on an evening play hour is light, not enthusiasm. Solar-rechargeable where the supply is unreliable',
            settlements: ['town', 'village'],
          },
          {
            text: '**A basic feature phone for a migrated parent’s call window** — where a child needs contact but not a smartphone, this separates the attachment from the algorithm for about ₹1,200',
            settlements: ['town', 'village'],
          },
          {
            text: '**Avoid parental spyware and covert monitoring apps.** They buy secrecy, not safety: the child moves to a friend’s handset and stops disclosing anything. Any monitoring is agreed openly with the child or is not done',
          },
          {
            text: '**Avoid paid "digital detox" programmes and screen-time subscription apps.** They charge for what Digital Wellbeing does free, and several resell usage data — solving a screen problem by monetising a child’s attention a second time',
          },
          {
            text: '**Avoid replacing the phone with a tablet, smart TV or a second screen "for studies".** The substitution is the problem; a different rectangle is not a substitute for the play hour',
          },
        ],
      },
    },
  },

  // ===========================================================================
  // 2. Elder isolation
  // ===========================================================================
  {
    slug: 'elder-companionship-circle',
    title: 'Elder Companionship Circle',
    tagline: 'A weekly-visit network so no elder living alone goes unchecked for a week',
    summary:
      'India is ageing while its working-age population moves, which produces two very different kinds of alone: the village elder whose children left for city work, and the metro elder behind a locked flat door in a building where nobody knows their name. This blueprint builds a consented register of elders living alone, matches each to a named visitor rather than a vague committee, sets an escalation rule for a missed check-in, and sweeps up the pensions and health entitlements that go unclaimed because the paperwork moved onto a phone.',
    stepsIntro: 'About 60 days from a first list to a roster nobody needs reminding to run:',
    steps: [
      'Build a consented register of elders living alone, held by one named custodian on paper — never circulated in a WhatsApp group. Consent is asked for plainly, and anyone may decline or leave.',
      'Recruit visitors and match them one-to-one. A named person is the whole design: “the group looks in on her” reliably means nobody does.',
      'Train visitors on what to observe (fall risk, medication lapses, mood, weight loss) and what never to do — no taking over money, decisions or the house.',
      'Write the escalation rule and test it: a missed check-in triggers a call, then a visit within a stated number of hours, then the named emergency contact and Elderline (14567).',
      'Run one combined health and entitlement day — blood pressure, sugar, vision and hearing screening alongside on-the-spot enrolment for pension, Ayushman and disability certification.',
      'Open a weekly day-centre slot at a temple, gurudwara, community hall or RWA room: chai, carrom, newspapers and a blood-pressure check, run at a fixed time.',
      'Review monthly and publish only aggregate numbers — visits made, referrals, enrolments. Never names, never photographs of anyone who did not ask to be photographed.',
    ],
    domains: ['health', 'mental-health'],
    materials: [
      'Consented elder register (paper, single named custodian)',
      'Visitor training module and observation checklist',
      'Per-household emergency card (medicines, doctor, blood group, contacts)',
      'Day-centre basics (mats, carrom board, BP monitor, chai)',
      'Grab bars and ramp materials for the highest fall-risk homes',
    ],
    durationDays: 60,
    costMin: 20000,
    costMax: 90000,
    volunteers: 10,
    sections: {
      'problem-understanding': `India is ageing while its working-age population moves, and that produces two different kinds of alone. In villages, elders hold a house and land their children left for city work, and a fall at night can go unnoticed until morning. In metros, elders live behind a locked door in a building where nobody knows their name and the security guard is the only daily human contact.

The harm compounds quietly:

- **Health** — missed medication, untreated pain, and falls that are discovered late rather than prevented
- **Mind** — depression read as "just old age" and therefore never named or treated
- **Money** — isolation is exactly what fraud calls select for, and there is nobody to check a story against
- **Rights** — pensions and health schemes go unclaimed because the paperwork now happens on a phone

Most affected: elders living entirely alone, widows, those with reduced mobility, and elders whose children are abroad or in another state — who will often not report a problem at all, for fear of worrying them.`,
      'vision-and-goals': `No elder in the locality goes a full week without a real human check-in, and somebody specific — by name — is responsible for each one.

First-year goals for a ward, village or apartment cluster:

- A living, consented register of every elder living alone, held privately
- Each registered elder matched to a named visitor, with a weekly visit and a mid-week call
- Every registered elder enrolled in the pension and health schemes they qualify for
- A written escalation route for a missed check-in, tested at least twice
- A monthly gathering elders attend as participants rather than as recipients of a welfare event`,
      'solution-design': `The design is deliberately low-tech: a register, a roster, and a rule that a missed check-in gets escalated rather than assumed fine. Technology is the fallback, not the service — an automated daily call is not company.

Two commitments make it work. **A named person, not a committee**, because diffuse responsibility is no responsibility. And **elders set the terms** — the visit day, what help is welcome, and what is nobody else’s business. A circle that decides things *for* elders reproduces exactly the loss of agency it set out to fix.

The adaptation by place size is its own section below, and so is the age-by-age participation ladder.`,
      'theory-of-change': `- **Inputs** — a consented register, trained visitors, a named custodian, a day-centre slot, and a written escalation rule
- **Activities** — weekly visits and mid-week calls, health and entitlement sweeps, the day centre, festival inclusion
- **Outputs** — elders registered and matched, visits completed, schemes enrolled, escalations triggered and resolved
- **Outcomes** — fewer late-discovered emergencies, better medication adherence, depression named and treated, fraud attempts caught early
- **Impact** — ageing alone stops being invisible, and the locality holds a standard it applies to every elder rather than to the ones with visible families

The chain breaks at consistency. A burst of visits after a tragedy, followed by nothing, is worse than a modest roster nobody has to be reminded to run.`,
      beneficiaries: `- **Primary** — elders living alone, especially widows, those with limited mobility, and those whose children have migrated; within them, the ones who will never ask for help
- **Secondary** — migrated children who gain a local contact and stop carrying constant low-grade dread; visitors, often younger people, who get something rarer than a volunteering certificate; ASHA workers whose rounds become better targeted

Participation is shaped by consent throughout. Elders choose the visit day, choose what is discussed, and can leave the register at any time. Where an elder wants to contribute rather than receive — teaching, storytelling, running the day centre — the circle rearranges itself around that, because it is the single strongest protection against the isolation it is treating.`,
      'roles-and-team': `Every rung below can start without waiting for the one above it.

### What one person can do

- Take responsibility for exactly one elder: a weekly visit at a fixed time and a mid-week call
- Learn their medicines and their doctor’s number before you need either
- Sit and listen without converting the visit into a task list — company is the intervention
- Notice and report the things that predict a crisis: weight loss, a new unsteadiness, a stopped medicine

### What a family can do

- If you have migrated, fix a call schedule rather than calling when you remember, and give a neighbour your number
- Put medication, doctor, blood group and contacts on one printed sheet by the door
- Make one visit a year non-negotiable, and write the arrangement down with your siblings — verbal ones collapse
- Review the bank statement together every month without taking over their money

### What a local community can do

- Build and maintain the consented register of elders living alone
- Run the buddy roster with a named visitor per elder and a real escalation rule for a missed check-in
- Open a weekly day-centre slot — chai, carrom, newspapers, a blood-pressure check
- Include elders in festivals as organisers, not as an audience honoured once a year

### What an NGO can do

- Train visitors on what to observe and on the hard limits — never take over finances, decisions or the house
- Run geriatric screening camps and hold the referral route to the district hospital
- Handle scheme paperwork: pension, Ayushman, disability certification
- Supervise, so a well-meaning volunteer network does not quietly become an unaccountable one

### What CSR can do

- Fund the day centre’s rent, chai and a part-time coordinator — the recurring line nobody else will pay
- Underwrite an ambulance tie-up and emergency response for the locality
- Give employees time to visit elders locally, and consider funding the same work in the districts your employees come from
- Pay for mobility aids, ramps and grab bars, which prevent the fall rather than treating it

### What government can do

- Maintain the panchayat or ward elder register and make Elderline (14567) locally known
- Run geriatric OPD and outreach under NPHCE, and use the ASHA rounds that already reach the door
- Clear pension enrolment backlogs on site rather than by summons to a distant office
- Enforce the Maintenance and Welfare of Parents and Senior Citizens Act where an elder is being neglected or dispossessed`,
      funding: `A ward, village or apartment cluster runs at ₹20,000–₹90,000 in the first year, most of it one-time:

- **Visitor training and materials** — ₹5,000–₹12,000 for a cohort of 10–15
- **Day-centre setup** — mats, carrom, newspapers, a BP monitor and a kettle: ₹8,000–₹25,000
- **Emergency cards and register** — ₹1,000–₹3,000
- **Home safety retrofits** — grab bars, a ramp, better lighting: ₹3,000–₹8,000 per high-risk home
- **Health-and-entitlement day** — ₹5,000–₹15,000 including screening consumables

Where it comes from: panchayat or ward funds and the day centre’s host institution for space, CSR for the coordinator and mobility aids, NPHCE for the clinical side, and migrated children who will very often fund a locality effort for their own parent’s neighbourhood. The line to protect is the part-time coordinator — a roster with nobody paid to chase it decays inside six months.`,
      'risks-and-mitigations': `- **The register leaks** → a list of elders living alone is a target list for fraud and burglary; keep it on paper with one named custodian, never in a group chat
- **A committee is "responsible", so nobody is** → one named visitor per elder, written down, with a stated backup
- **A volunteer takes over an elder’s money or decisions** → state the limit in training, and make any financial involvement automatic grounds for removal from the roster
- **Elders treated as a welfare object** → they set the terms and are invited to run things; a circle that decides for them recreates the problem
- **A crisis burst, then nothing** → design the smallest roster you can actually sustain, not the one that looks impressive at launch
- **Depression missed as "old age"** → visitors screen for mood and appetite and refer; the district programme and Elderline exist for this
- **Family conflict spills into the circle** → visitors are not mediators in inheritance or property disputes; escalate to the NGO and, where there is neglect, to the statutory route`,
      milestones: `1. **Weeks 1–2** — anchor group formed, custodian named, consent script agreed, first 20 elders registered
2. **Weeks 3–4** — visitors recruited and trained; one-to-one matching done and written down
3. **Week 5** — escalation rule agreed and dry-run tested once
4. **Weeks 5–8** — weekly visits begin; emergency cards placed in every registered home
5. **Week 8** — combined health and entitlement day; day-centre slot opens
6. **Month 3** — escalation tested a second time, unannounced; fix whatever failed
7. **Month 6** — review coverage honestly: which elders are still unvisited, and why
8. **Month 12** — coordinator funded for a second year, register handed to a standing custodian, aggregate results published`,
    },
    facets: {
      'settlement-adaptation': {
        v: 1,
        intro:
          'Being alone at 75 means something different behind a locked flat door and at the end of a village lane. What changes is not the visit — it is who already reaches the door, and what a missed check-in costs in travel time.',
        rows: [
          {
            settlements: ['mega-city'],
            text: 'The barrier is anonymity, not distance. The RWA already holds the resident list, the lift and the noticeboard, so a per-floor buddy roster costs nothing to convene. Pair it with a milk-and-newspaper alert — an uncollected bottle at 9am is the cheapest emergency signal ever invented, and the vendor is already there daily.',
          },
          {
            settlements: ['mega-city', 'large-city'],
            text: 'Domestic staff, guards and delivery workers see an elder more often than any volunteer will. Brief them on the escalation number and put it on the gate register — but never hand them the elder register itself, which is a different thing entirely.',
          },
          {
            settlements: ['large-city', 'small-city'],
            text: 'Kin often live in the same city but stretched thin across a two-hour commute, so the circle supplements family rather than replacing it. Say that out loud at the first meeting — adult children who think they are being replaced disengage, and they are the ones who fund this.',
          },
          {
            settlements: ['small-city', 'town'],
            text: 'The structure already exists and needs reviving, not inventing: a temple, gurudwara, church hall, reading room or mahila mandal room that is empty on weekday mornings. Ask for one fixed slot rather than a building.',
          },
          {
            settlements: ['town', 'village'],
            text: 'Ride on rounds that already happen. ASHA and anganwadi workers reach doors weekly under NPHCE; adding an elder check to an existing round costs a few minutes, where building a parallel visit network costs a year. Keep the register with the panchayat, not with a visiting NGO that may leave.',
          },
          {
            settlements: ['village'],
            text: 'Migration is the defining fact — the children are in Kerala, the Gulf or a metro, and the elder will not tell them anything is wrong. Fix scheduled video or voice calls so contact is planned rather than accidental, and give one neighbour the migrated child’s number with the elder’s consent.',
          },
          {
            settlements: ['village'],
            text: 'Distances are long and volunteers are few, so the roster must be small and honest: pair each elder with the nearest household, not the most enthusiastic one. An escalation rule that requires a 40-minute walk after dark is a rule that will not be followed — write the response time you can actually meet, even if it is four hours.',
          },
          {
            settlements: ['village'],
            text: 'Land and property disputes sit under a surprising number of village elder-neglect cases. Visitors observe and escalate; they do not mediate. The Maintenance and Welfare of Parents and Senior Citizens Act tribunal is the route, and the SDM is the officer.',
          },
        ],
      },
      'age-participation': {
        v: 1,
        intro:
          'Elders are the reason this exists, but a circle that decides things *for* them reproduces the loss of agency it set out to fix. So the 60+ band here has jobs, not just visits — and everyone else has something specific to do at their own age.',
        rows: [
          {
            ages: ['kids'],
            actor: 'family',
            text: 'Go along on the weekly visit. A child in the room changes what an hour feels like more than any activity an adult can plan',
          },
          {
            ages: ['kids'],
            actor: 'community',
            text: 'Read the newspaper aloud at the day centre for elders whose vision has gone — a nine-year-old does this well and it is a genuine service, not a photo opportunity',
          },
          {
            ages: ['kids'],
            actor: 'community',
            text: 'Record the story hour: ask an elder about the locality fifty years ago and write down what they say. The elder is the expert and the child is the student, which is the correct direction',
          },
          {
            ages: ['youth'],
            actor: 'individual',
            text: 'Take responsibility for exactly one elder — a weekly visit at a fixed time and a mid-week call. Learn their medicines and their doctor’s number before you need either',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Run the entitlement paperwork: pension, Ayushman, disability certification. The forms moved onto a phone and that is precisely the barrier — a 20-year-old with a smartphone clears in an afternoon what has blocked an elder for two years',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Set up and maintain the scheduled video calls with migrated children, including teaching the elder to answer one unaided',
          },
          {
            ages: ['youth'],
            actor: 'individual',
            text: 'Sit and listen without converting the visit into a task list. Company is the intervention; the checklist is only how we know the visit happened',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Be the named custodian of the register — one person, on paper, who never puts it in a group chat. This is the highest-trust job in the blueprint',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Own the escalation rule and dry-run it twice, once unannounced: a missed check-in triggers a call, then a visit within a stated number of hours, then the named emergency contact and Elderline (14567)',
          },
          {
            ages: ['adults'],
            actor: 'family',
            text: 'If you have migrated, fix a call schedule rather than calling when you remember, and give a neighbour your number. Write the visiting arrangement down with your siblings — verbal ones collapse at the first crisis',
          },
          {
            ages: ['adults'],
            actor: 'family',
            text: 'Review the bank statement together every month without taking over their money. Noticing an unusual debit is the job; holding the passbook is not',
          },
          {
            ages: ['adults'],
            actor: 'csr',
            text: 'Fund the part-time coordinator and the day centre’s rent and chai — the recurring line nobody else will pay, and the one whose absence kills the roster inside six months',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Run the day centre. The person who decides the timing, the chai and whether carrom or cards should be an elder, and the circle should have no view on it',
          },
          {
            ages: ['seniors'],
            actor: 'individual',
            text: 'Visit another elder. A mobile 65-year-old checking on a housebound 82-year-old is the most sustainable pairing in this blueprint, and it is company in both directions',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Sit on the consent conversation. An elder asking another elder whether they want to be on a register gets an honest answer where a young volunteer with a clipboard gets a polite one',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Organise the festival rather than being honoured at it — shawl-and-garland events once a year are the exact opposite of what this blueprint is for',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Teach. Cooking, tailoring, bhajans, accounts, the local language, how the panchayat actually works — an elder with a weekly class is not an elder anyone needs to check on',
          },
          {
            ages: ['seniors'],
            actor: 'individual',
            text: 'Set your own terms and say them plainly: the visit day, what help is welcome, what is nobody else’s business, and the right to leave the register at any time without explaining why',
          },
        ],
      },
      'appropriate-technology': {
        v: 1,
        intro:
          'Technology is the fallback here, not the service — an automated daily call is not company. Every tool below has to pass three tests: does it work on a ₹6,000 Android or no device at all, does it keep working the day the grant ends, and does it avoid turning a list of elders living alone into somebody’s dataset?',
        rows: [
          {
            text: '**Paper, one copy, one named custodian** — the register, the roster and the visit log. A list of elders living alone is a target list for fraud and burglary; paper in a locked drawer has no export button and no breach',
          },
          {
            text: '**Elderline (14567)** — free, government-run, works from any phone including a feature phone, and is the escalation backbone. No app, no data, no cost. Paint the number on the day-centre wall',
          },
          {
            text: '**The printed emergency card** — medicines, doctor, blood group, blood pressure history and two contacts, on one A4 sheet taped by the door. Costs ₹5 and is the single most useful object in an emergency, because an ambulance crew cannot unlock a phone',
          },
          {
            text: '**No device at all: the milk-and-newspaper signal.** An uncollected bottle or paper by 9am triggers a knock. The vendor already comes daily, costs nothing extra, and catches an overnight fall faster than any wearable',
            settlements: ['mega-city', 'large-city', 'small-city', 'town'],
          },
          {
            text: '**A ₹1,200 feature phone with the visitor’s number on speed dial 1** — for an elder who does not want a smartphone and should not be pushed into one. Big keys, month-long battery, no updates that move the buttons',
          },
          {
            text: '**A shared handset for the video call** — the visitor carries their own phone to the visit and dials the migrated child. This needs one device for twenty elders instead of twenty devices, and works fine on intermittent 4G if you keep the call to voice when video stutters',
          },
          {
            text: '**A ₹1,500 digital BP monitor and a ₹300 pill organiser per high-risk home** — a weekly reading written on the card catches drift, and a sorted week of medicines catches the missed dose that puts someone in hospital',
          },
          {
            text: '**Grab bars, a ramp and a ₹400 LED bulb on the route to the toilet (₹3,000–₹8,000 per home)** — this is the highest-return technology in the blueprint. It prevents the fall; everything else responds to it',
          },
          {
            text: '**Avoid putting the register in a WhatsApp group, a shared Google Sheet or anyone’s personal phone.** One forward and a fraud caller has a verified list of isolated elders with addresses. This is the failure that ends the whole circle, and it happens by convenience, not malice',
          },
          {
            text: '**Avoid GPS trackers, fall-detection wearables and eldercare subscription apps sold on a per-elder monthly fee.** They surveil rather than accompany, most need a charged device the elder will not charge, and the service dies the month the CSR grant does — leaving a family that stopped visiting because an app said it was watching',
          },
          {
            text: '**Avoid automated daily check-in robocalls and "AI companion" pilots.** They generate a compliance record, not a relationship, and a system that logs a check-in without a human being present is worse than nothing: it tells the roster that someone was seen when nobody was',
          },
        ],
      },
    },
  },

  // ===========================================================================
  // 3. Road safety
  // ===========================================================================
  {
    slug: 'safe-streets-crash-prevention',
    title: 'Safe Streets Crash Prevention',
    tagline: 'Fix the three places where your locality’s crashes actually happen',
    summary:
      'India loses more than 1.5 lakh people to road crashes each year, and they do not fall evenly across the map — they cluster at a small number of identifiable spots, usually a junction, a school gate, or a highway stretch with no way to cross. This blueprint runs a daytime-and-after-dark blackspot audit, fixes what paint and bollards can fix within the month, and turns the rest into an evidence-backed demand that a PWD, NHAI or municipal engineer cannot dismiss as anecdote.',
    stepsIntro:
      'About 75 days from the first audit walk to three fixed locations and a demand on record:',
    steps: [
      'Gather the crash data that already exists — traffic police records, the hospital casualty register, ambulance call logs (112, or 108 where your state runs it) — and add a week of your own geo-tagged near-miss observation.',
      'Walk the audit twice: once by day and once after dark. They are different roads, and the night one is where most deaths happen.',
      'Rank what you found and pick exactly three locations. Photograph and pin each, and name what is failing: crossing, sightline, speed, lighting or footpath.',
      'Do the fixes you can do this month — road marking, bollards, trimming the hedge, reflective tape, and moving the parking that blinds the crossing.',
      'Treat the school gate: marshals at opening and closing, a marked crossing, and a barrier that stops a child running straight onto the carriageway.',
      'Submit one evidence-backed demand letter to the PWD, NHAI or ULB naming the three spots with photographs, GPS pins and a specific rectification ask, copied to the district road-safety cell.',
      'Re-count at month 6 — crashes and near-misses at the three spots — and escalate anything unanswered, including through an RTI on rectification status.',
    ],
    domains: ['safety', 'mobility'],
    materials: [
      'Blackspot audit forms and a GPS-enabled phone',
      'High-visibility vests and torches for the night walk',
      'Road-marking paint, bollards and reflective tape',
      'School-gate barricades and signage',
      'Solar streetlight (per unlit blackspot)',
    ],
    durationDays: 75,
    costMin: 40000,
    costMax: 250000,
    volunteers: 10,
    sections: {
      'problem-understanding': `India loses over 1.5 lakh people to road crashes every year, and they do not fall evenly across the map. They cluster at a small number of identifiable spots — a junction, a school gate, a stretch of highway with no way to cross. Pedestrians, cyclists and two-wheeler riders account for most deaths, which means the people dying are largely the ones who were not inside a car.

What produces a blackspot is rarely mysterious:

- **No safe crossing** where people visibly need to cross, so they cross anyway
- **Blocked sightlines** from parking, hoardings, encroachment or an untrimmed hedge
- **Speed set by road design** rather than by the signboard — a wide, straight, unlit stretch invites it
- **Darkness**, which carries a disproportionate share of deaths on unlit roads
- **The golden hour lost** to no ambulance, no bystander willing to stop, and no plan

Most affected: schoolchildren crossing to a school on the wrong side of a main road, women and elders walking where there is no footpath at all, and delivery and gig riders whose exposure is now measured in hours per day.`,
      'vision-and-goals': `Three named locations measurably safer within a year, and a locality that has learned to argue with evidence instead of outrage.

First-year goals:

- Three blackspots identified with data and fixed or formally accepted for rectification
- Zero-cost fixes done within 30 days of the audit — marking, sightlines, reflective tape, parking moved
- A school gate treated at every school on a main road in the catchment
- A written response on record from the PWD, NHAI or ULB, escalated by RTI if it does not come
- Crash and near-miss counts at the three spots re-measured at month 6 and published, including where nothing improved`,
      'solution-design': `Start with three spots, not the whole locality. An audit that names three fixable locations and pursues them to completion beats a general road-safety campaign every single time.

The sequence is deliberate: **count before you claim** (a week of geo-tagged crash and near-miss observation), **fix what paint and bollards can fix now** while the capital request grinds forward, then **escalate the structural asks with evidence** an engineer cannot wave away as anecdote.

The adaptation by place size is its own section below, and so is the age-by-age participation ladder.`,
      'theory-of-change': `- **Inputs** — crash data, a trained audit team, paint and materials, and one person willing to chase correspondence for a year
- **Activities** — day and night audits, immediate low-cost fixes, school-gate treatment, the demand letter and its follow-up
- **Outputs** — three documented blackspots, fixes completed, a filed demand with a written response, marshals posted
- **Outcomes** — crashes and near-misses fall at the treated spots; children cross where it is safe; night visibility improves
- **Impact** — the locality gains a repeatable method and an agency relationship, so the next three spots take half as long

The chain breaks at follow-up. Agencies move on a schedule measured in quarters, and most community efforts stop writing after the second unanswered letter — which is precisely when the file starts moving.`,
      beneficiaries: `- **Primary** — schoolchildren on foot, pedestrians and cyclists on roads with no footpath, two-wheeler riders at the treated junctions, and gig and delivery riders who are on those roads all day
- **Secondary** — vendors whose sightlines and pitches get formalised rather than blamed; drivers, who benefit from a road that stops springing surprises; the ambulance service, whose response route becomes predictable

Participation is shaped by who actually walks the road. The audit team must include women (who will name after-dark problems the daytime walk misses entirely), schoolchildren or their parents, and at least one person who uses the road as a vendor or rider rather than passing through it in a car.`,
      'roles-and-team': `Every rung below can start without waiting for the one above it.

### What one person can do

- Wear a helmet and buckle it, and stop using the phone while riding — one call is the entire crash
- Photograph and report one blackspot with a location pin; a report with a photo and a pin gets acted on far more often than a complaint without one
- Learn that stopping to help an injured person is legally protected in India, and stop
- Slow down where children walk, whatever the signboard says

### What a family can do

- Helmets for pillion riders including children, and no triple-riding — no exceptions for a short distance
- Walk the school route with your child and agree exactly where they cross
- Put reflective tape on the family cycle, cart and two-wheeler; it costs almost nothing and works at night
- Refuse to let an underage child ride, however routine it has become locally

### What a local community can do

- Run the blackspot audit walk twice — daytime and after dark
- Post parent marshals at the school gate at opening and closing time
- Submit one evidence-backed demand letter naming three locations, with photographs, pins and a rectification ask
- Keep sightlines clear: trim the hedge, move the hoarding, stop the parking that blinds the crossing

### What an NGO can do

- Supply the audit methodology and hold the data so the ask stays credible
- Chase the agency correspondence for the year it takes — the part communities reliably drop
- Train first responders, because the golden hour is a local capability and not just an ambulance’s job
- Publish before-and-after crash counts honestly, including the spots where nothing improved

### What CSR can do

- Fund helmets and reflective jackets for vendors, cyclists, gig riders and school-run drivers
- Underwrite a junction redesign or a lit crossing — visible, one-time, and exactly the budget agencies lack
- Support ambulance response and first-responder training across the district
- Start with the road outside your own gate: factory and campus entries are blackspots in their own right

### What government can do

- Rectify identified blackspots through the PWD, NHAI or ULB, and publish the list and its status
- Calm speeds by design — raised crossings, rumble strips, narrowed entries — instead of relying on signboards
- Light the road; unlit rural stretches are where the night deaths concentrate
- Enforce visibly and consistently, run the emergency ambulance response (112, or 108 where the state operates it), and make Good Samaritan protection widely known`,
      funding: `₹40,000–₹2.5 lakh covers a three-spot programme; the structural asks are public capital the blueprint’s job is to *win*, not to fundraise for.

- **Audit and documentation** — ₹5,000–₹15,000
- **Road marking, bollards, reflective tape and signage** — ₹20,000–₹70,000
- **School-gate kit** — marshal vests, barricades, crossing paint: ₹10,000–₹30,000
- **Solar streetlight** — ₹15,000–₹60,000 per unlit point
- **First-responder training** — ₹8,000–₹20,000 for a batch

Where it comes from: ward or panchayat funds for marking and lighting, CSR for helmets, jackets and a junction treatment, MP/MLA local-area funds for a streetlight or crossing, and the road-owning agency for anything structural. Do not spend community money on work the road owner is statutorily obliged to do — document it and demand it.`,
      'risks-and-mitigations': `- **The audit becomes a wish list of forty problems** → three spots, ranked, or the whole effort dissipates
- **Paint fades and nobody reapplies it** → name an owner and put reapplication on a calendar before you paint anything
- **Enforcement without design change** → speed returns the day the police leave; design is what holds
- **The community blames "bad drivers" and stops there** → start every audit at the design failure, not the moral one
- **The demand letter goes unanswered** → escalate on a schedule, and use RTI on rectification status; unanswered is not the same as refused
- **Untrained marshals standing in live traffic** → vests, training and a defined position, never volunteers improvising in a carriageway
- **Night audit puts women volunteers at risk** → walk in pairs with vests and torches, agreed routes, never alone
- **Vendors blamed and evicted for sightlines** → relocate a pitch with them rather than clearing it; an audit that costs someone their livelihood loses the locality`,
      milestones: `1. **Weeks 1–2** — data gathered from police, hospital and 108; audit team formed with women, parents and a rider or vendor on it
2. **Weeks 3–4** — day and night audit walks completed; three spots ranked and documented with photographs and pins
3. **Weeks 4–6** — zero-cost and low-cost fixes done: marking, sightlines, reflective tape, parking moved
4. **Week 6** — school-gate treatment live with trained marshals
5. **Week 8** — demand letter filed with the road-owning agency and copied to the district road-safety cell
6. **Month 3** — first follow-up; escalate in writing if unanswered
7. **Month 6** — re-count crashes and near-misses at the three spots; publish the comparison
8. **Month 12** — at least one structural rectification accepted or delivered; next three spots selected`,
    },
    facets: {
      'settlement-adaptation': {
        v: 1,
        intro:
          'The crash mechanism changes with the road, and the road changes with the settlement. Who owns the tarmac changes too — and that determines who you write to.',
        rows: [
          {
            settlements: ['mega-city'],
            text: 'Junction design and enforcement carry the load: turning conflicts, parking that blinds a crossing, footpaths missing or occupied by two-wheelers. Traffic police crash data genuinely exists here, so ask for it in writing rather than counting from scratch. Tactical fixes — paint, bollards, a raised crossing — can be piloted over a single weekend and made permanent later.',
          },
          {
            settlements: ['mega-city', 'large-city'],
            text: 'A ring road or elevated corridor cuts the city in half with no service road and no crossing for kilometres, so people cross the expressway on foot because the alternative is a two-kilometre detour. The ask is a signalised or grade-separated crossing at the desire line people already use — measure where they actually cross, not where the plan says they should.',
          },
          {
            settlements: ['large-city', 'small-city'],
            text: 'School gates open straight onto arterials with no set-back and no marshal. School-gate treatment plus demanded crossings does more here than anything else on the list, and the ULB has both the budget line and the statutory duty.',
          },
          {
            settlements: ['small-city', 'town'],
            text: 'A state highway usually runs directly through the market, mixing 60 km/h through-traffic with shoppers, handcarts and parked trucks. Speed calming at the town entry and exit — narrowed entries, rumble strips, a raised crossing at the market — does most of the work. This is state PWD territory, not the municipality’s.',
          },
          {
            settlements: ['town', 'village'],
            text: 'The deadliest and most neglected case: a National or State Highway passing through a settlement with no footpath, no lit crossing, no underpass, cattle on the carriageway and the school on the far side. The asks are specific — rumble strips, retro-reflective signage, a lit and marked crossing, and where the case is strong, a foot overbridge or underpass from NHAI or the state PWD.',
          },
          {
            settlements: ['village'],
            text: 'Establish who owns the road before you write a single letter. A village road is the panchayat’s, a state highway is PWD’s, a national highway is NHAI’s — and a demand letter sent to the wrong owner buys you six months of silence. Route the resolution through the gram sabha so the ask arrives with a body behind it.',
          },
          {
            settlements: ['village'],
            text: 'Night visibility and emergency response dominate everything else. Retro-reflective tape on carts, cycles, cattle and walking sticks, plus one working streetlight at the junction, saves more lives here than any campaign — and where the nearest ambulance is 40 minutes away, first-responder training is not a supplementary activity, it is the intervention.',
          },
        ],
      },
      'age-participation': {
        v: 1,
        intro:
          'Road-safety work involves standing near moving traffic, so this ladder is not symmetric. No child goes anywhere near a carriageway on this blueprint — and no adult pretends the elders are only here to be protected.',
        rows: [
          {
            ages: ['kids'],
            actor: 'individual',
            text: 'Draw the route map — from the footpath, the school compound or the verandah, never the road edge. Mark where you actually cross, where a parked truck hides you, and where the streetlight is dead. This is the map the audit team works from',
          },
          {
            ages: ['kids'],
            actor: 'community',
            text: 'Run the reflective-tape workshop in the school yard: taping cycles, school bags, carts and walking sticks. A ₹60 roll and an afternoon, entirely off the road, and it is the highest lives-per-rupee task in the blueprint',
          },
          {
            ages: ['kids'],
            actor: 'family',
            text: 'Walk the school route with a parent and agree one crossing point out loud, then use only that one. A child who names the spot keeps to it in a way a child who is told the spot does not',
          },
          {
            ages: ['kids'],
            actor: 'community',
            text: 'Be the reason the school-gate case is made — the count of how many children cross a main road at 8:15am, taken by an adult from inside the gate, is the single most persuasive number in the demand letter. Children never count traffic, never walk the night audit, and never stand in a carriageway holding a clipboard. If that feels over-cautious, look at who the blackspot kills',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Run the week of near-miss counting from a set-back position — a rooftop, a shop verandah, a compound wall. A tally on paper from ten metres back is as good as one from the kerb and nobody dies collecting it',
          },
          {
            ages: ['youth'],
            actor: 'individual',
            text: 'Helmet on and buckled, and the phone stays in the pocket while riding. This band supplies a large share of the two-wheeler deaths this blueprint counts — the honesty starts on your own bike before it reaches the demand letter',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Walk the after-dark audit in pairs with vests and torches on an agreed route. The night road is a different road, and it is where most of the deaths are',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Own the evidence file: geo-tagged photographs, GPS pins, the before-and-after set. An engineer dismisses a complaint and acts on a pin with a photograph attached',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Stand as a trained school-gate marshal at opening and closing — vest, defined position, and never improvising inside a live lane',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'File the demand letter with the PWD, NHAI or ULB, copy the district road-safety cell, and then chase it for the full year. Most efforts stop after the second unanswered letter, which is exactly when the file starts moving',
          },
          {
            ages: ['adults'],
            actor: 'family',
            text: 'Helmets for pillion riders including children, no triple-riding, and no underage child on a two-wheeler however routine it has become locally',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Keep the sightlines clear month after month — trim the hedge, move the hoarding, stop the parking that blinds the crossing. Unglamorous, free, and it decays back within a season if nobody owns it',
          },
          {
            ages: ['seniors'],
            actor: 'individual',
            text: 'Time your own crossing and report the number. Signal phases and refuge islands are designed around a walking speed of about 1.2 metres a second — a pace many people over 70 cannot hold — and pedestrians in this band die at rates far above their share of the road. Your stopwatch reading is the evidence that gets the phase extended',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Hold the daytime marshal slot and the audit register. Retired people can keep a fixed daily position that working parents cannot, and continuity is what this blueprint runs short of',
          },
          {
            ages: ['seniors'],
            actor: 'family',
            text: 'Reflective tape on the walking stick, the cycle and the sari or dhoti hem, and a ₹200 torch after dark. On an unlit village road a person in dark clothing is invisible to a driver until about 30 metres — too late at 60 km/h',
            settlements: ['town', 'village'],
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Carry the institutional memory of the road: which junction changed when the bypass opened, which crossing existed before the widening, which promise an engineer made in 2019. Agencies rely on nobody remembering',
          },
        ],
      },
      'appropriate-technology': {
        v: 1,
        intro:
          'The test every tool here has to pass: does it work on a ₹6,000 Android or a shared handset, does it work when 4G drops out in the middle of the audit, and does the data still belong to the locality after the grant closes?',
        rows: [
          {
            text: '**Retro-reflective tape (₹40–₹120 a roll)** — the highest lives-per-rupee item in the entire blueprint. Goes on cycles, handcarts, cattle horns, walking sticks, school bags and the rear of a parked truck. No power, no device, no maintenance beyond replacing it once a year',
          },
          {
            text: '**Paper audit form, a pencil and a stopwatch** — the no-device option, and it is not a downgrade. Tally marks for near-misses, two chalk marks a measured 50 metres apart and a stopwatch for speed, a photocopied form per spot. A locality with no smartphone at all can run this blueprint end to end',
          },
          {
            text: '**The phone camera you already have** — a photograph with a recognisable landmark in the frame, taken from the same position by day and after dark, is what converts "the junction is dangerous" into a file an engineer has to answer',
          },
          {
            text: '**OsmAnd or Organic Maps, with OpenStreetMap** — free, no account, full offline maps, and pins export as GPX or KML you keep. The corrections you make to the base map stay public rather than becoming a vendor’s asset',
          },
          {
            text: '**Any offline GPS-logger app** — records a pin with no data connection and syncs later. The audit walk cannot depend on a signal, because the unlit rural stretch you most need to document is usually where the signal dies',
          },
          {
            text: '**iRAD / eDAR — the government’s own crash database** — request the blackspot list and crash records for your stretch from the traffic police or district road-safety cell. It is official, it is free, and it is data about your own locality that you should never be paying a third party for',
          },
          {
            text: '**112, and 108 where your state runs it** — works from any phone including a ₹1,200 feature phone, no app and no data. Paint the number on the blackspot signboard; the golden hour is lost to nobody knowing what to dial as often as to distance',
          },
          {
            text: '**Road-marking paint (₹250–₹600 a litre) and a ₹150 hi-vis vest** — ordinary paint fades in about a season and thermoplastic does not, so budget the reapplication before you budget the paint. Name the owner and put the date on a calendar',
          },
          {
            text: '**Avoid "smart city" ITS and AI-camera packages.** A vendor will quote several lakh per junction for automated enforcement. It generates challans, not survivors — the crash happens because the geometry invites 70 km/h past a school gate, and no camera changes geometry. A raised crossing at one-twentieth the cost does',
          },
          {
            text: '**Avoid proprietary survey and mapping platforms sold on a per-seat licence.** The pins, photographs and counts live inside someone else’s account, and when the CSR cycle ends the licence lapses and a year of evidence becomes unreadable. Anything you cannot export as CSV, GPX or plain photographs is not yours',
          },
          {
            text: '**Avoid paid crash-data dashboards and subscription analytics.** Several resell police and iRAD figures — public records you can requisition free, and file an RTI for if they are withheld — back to the community that generated them. Pay for a footbridge, not for a chart of your own dead',
          },
        ],
      },
    },
  },

  // ===========================================================================
  // 4. Household air quality
  // ===========================================================================
  {
    slug: 'clean-air-at-home',
    title: 'Clean Air at Home',
    tagline: 'Cut the smoke people actually breathe — the kitchen first, then the street',
    summary:
      'The most damaging air most Indians breathe is not on the street but in the kitchen, and for households that already have an LPG connection the failure point is almost never the connection — it is the refill. This blueprint ranks interventions by how much air a person actually breathes: vent and separate the cooking fire, make the refill affordable enough to stick, and end the open burning a community can stop by itself at no cost. It carries an urban variant for ambient PM2.5, construction dust and school-day protocols.',
    stepsIntro:
      'About 90 days from measuring what people actually breathe to a kitchen that vents and a locality that has stopped burning:',
    steps: [
      'Survey cooking fuel, kitchen ventilation, refill frequency and who does the cooking — and screen for cough, wheeze and eye irritation during the same visit.',
      'Place two or three low-cost monitors, including one inside a representative kitchen. The kitchen number is what changes minds; the ambient number rarely does.',
      'End open waste and leaf burning first. It is free, immediate, entirely within community control, and it buys credibility for the harder asks.',
      'Retrofit ventilation wherever the fire will realistically stay: a window, a chimney over the cooking area, and moving the fire out of any room people sleep in.',
      'Set up refill financing — a small monthly savings group beats another awareness session for households that are already convinced but cannot find ₹1,000 at once.',
      'Run the seasonal protocol: ventilation messaging before winter closes kitchens up, and an agreed school rule for outdoor activity on severe-air days.',
      'Verify at months 3 and 6 that the stove and chimney are actually in use rather than merely installed, and repeat the health screening.',
    ],
    domains: ['health', 'environment', 'climate'],
    materials: [
      'Household fuel and ventilation survey forms',
      '2–3 low-cost PM2.5 monitors, at least one indoor',
      'Chimney and ventilation retrofit materials',
      'Improved cookstoves (where LPG genuinely will not stick)',
      'Public air-quality display board',
    ],
    durationDays: 90,
    costMin: 60000,
    costMax: 300000,
    volunteers: 8,
    sections: {
      'problem-understanding': `The most damaging air most Indians breathe is not on the street — it is in the kitchen. Cooking on wood, dung or crop residue in an unvented room exposes whoever cooks, and whoever is strapped to her back, to smoke concentrations far beyond any ambient standard. It is one of India’s largest environmental health burdens and it falls almost entirely on women and under-fives.

The failure point is usually not the LPG connection. Ujjwala put cylinders into tens of millions of homes; what lapses is the **refill**, because paying for a cylinder in one lump sum — even where the household is eligible for the PMUY subsidy, which lands back in the account only after the purchase — is a completely different problem from firewood that is free to gather. Households then run a dual system — LPG for tea, chulha for the long-cooking meal — and the exposure stays roughly where it was.

In cities the mix inverts: ambient PM2.5 from traffic, construction dust and open waste burning enters homes that cannot seal against it, and the seasonal peaks land on the same lungs.

Most affected: the woman who cooks, infants held near the fire, elders with existing lung disease, and outdoor workers who have no indoor hours at all.`,
      'vision-and-goals': `Measurably less smoke in the rooms where people spend their time, achieved in the order that actually changes exposure rather than the order that photographs well.

First-year goals for a village, ward or cluster:

- Open waste and leaf burning ended locally, verified by observation rather than by declaration
- 100+ kitchens vented — a window, a chimney, or the fire moved out of a sleeping room
- Refill savings running in enough households that dual-fuel use drops measurably
- Indoor PM2.5 in monitored kitchens down substantially against the baseline, published locally
- Respiratory screening repeated at month 6 with referrals completed, not just recorded`,
      'solution-design': `Rank interventions by how much air a person actually breathes and the order is nearly always kitchen, then immediate surroundings, then ambient. A household that stops burning its own waste and vents its kitchen gains far more than one that buys an air purifier.

Three moves, in order. **Vent and separate** — a window, a chimney over the cooking area, the fire out of the sleeping room, infants away from it. **Shift the fuel and keep it shifted** — the refill is the entire battle, and a savings mechanism beats another awareness drive. **Stop the local sources** — waste and leaf burning is the one large emitter a community can end by itself, at no cost.

The adaptation by place size is its own section below, and so is the age-by-age participation ladder.`,
      'theory-of-change': `- **Inputs** — a fuel and ventilation survey, monitors including an indoor one, retrofit materials, and a refill savings mechanism
- **Activities** — ending open burning, kitchen retrofits, refill financing, seasonal messaging, health screening
- **Outputs** — kitchens vented, stoves in verified use, savings groups running, burning incidents down, monitor readings published
- **Outcomes** — indoor PM2.5 falls; cough, wheeze and eye irritation decline; dual-fuel use drops and stays down
- **Impact** — the household’s single largest environmental health exposure is structurally reduced, and it does not rebound when the project ends

The chain breaks at *use*, not at installation. Improved stoves have a long global history of being delivered, photographed and then stacked in a corner — which is why verification at months 3 and 6 is a step and not an afterthought.`,
      beneficiaries: `- **Primary** — the woman who cooks, who carries the highest single exposure in the household; infants and under-fives held near the fire; elders with existing respiratory disease
- **Secondary** — the whole household, since kitchen smoke does not stay in the kitchen; neighbours, once open burning stops; schoolchildren, once outdoor-activity rules follow the air rather than the timetable

Participation is shaped by talking to the person who actually cooks, not to the head of household. Retrofit decisions — where the window goes, whether the chimney interferes with the cooking position — are hers to make, and a retrofit designed without her is a retrofit that gets worked around.`,
      'roles-and-team': `Every rung below can start without waiting for the one above it.

### What one person can do

- Stop burning waste and leaves; it is the single biggest emitter any individual actually controls
- Open a window while cooking and keep the fire away from where anyone sleeps
- Keep infants and toddlers out of the kitchen while the fire is lit
- Do not smoke indoors — in that room it dwarfs everything else on this list

### What a family can do

- Budget the refill: a small monthly set-aside turns a lump-sum cylinder into a manageable line
- Cut a window or fit a chimney over the cooking area; ventilation is cheaper than any device
- Cook outdoors or on a verandah in dry weather, and never seal the kitchen up for warmth in winter
- Get anyone with a persistent cough screened rather than treating it as normal

### What a local community can do

- End open waste and leaf burning locally — social enforcement moves faster than any notice
- Run a refill savings group so cylinders are bought from a pooled fund
- Plant and maintain a tree screen along the dustiest stretch and keep roadside dust damped
- Put one monitor and a public display where people already gather, so the number becomes common knowledge

### What an NGO can do

- Run the kitchen retrofit programme and verify installation *and* use, not just delivery
- Screen for respiratory illness, refer, and hold the before-and-after health data
- Broker refill financing and troubleshoot Ujjwala paperwork
- Test honestly and publish, including where a retrofit failed to change behaviour

### What CSR can do

- Subsidise refills — unglamorous, and the single highest-impact rupee available here
- Fund chimney and ventilation retrofits at scale, and monitors for schools and anganwadis
- Clean up your own contractors’ sites; construction dust compliance is directly within your control
- Support health screening camps rather than one-day awareness events

### What government can do

- Sustain Ujjwala refill support and fix the distribution gaps that push households back to biomass
- Use ASHA and anganwadi contact to carry the exposure message and catch respiratory illness early
- Enforce construction dust rules and open-burning bans, and make the complaint route locally known
- Deliver the city’s National Clean Air Programme plan against published, checkable milestones`,
      funding: `₹60,000–₹3 lakh for a village or ward programme, depending almost entirely on how many kitchens are retrofitted:

- **Survey and health screening** — ₹8,000–₹20,000
- **Low-cost monitors (2–3, one indoor)** — ₹12,000–₹45,000
- **Chimney or ventilation retrofit** — ₹1,200–₹3,500 per kitchen
- **Improved cookstove** — ₹1,500–₹4,000 per household where LPG will not stick
- **Refill support fund** — seeded at ₹15,000–₹80,000 and revolving thereafter

Where it comes from: CSR is the natural fit for retrofits and the refill fund, since both are recurring and unglamorous; panchayat and ward funds for the display board and tree screen; NCAP city funds in covered cities; and household contribution of 10–20% on the retrofit, which measurably improves the odds it stays in use. Protect the refill fund above everything else — it is the line that decides whether the chulha comes back.`,
      'risks-and-mitigations': `- **Stove delivered, never used** → the classic failure of this sector; verify use at months 3 and 6, not delivery, and design with the woman who cooks
- **Refill lapses and the chulha returns** → the savings group is not optional; a retrofit without refill affordability is temporary
- **Purifiers bought for households that cannot seal a window** → spend on ventilation and fuel first; the device is the last rupee, not the first
- **An awareness campaign where the real constraint is cash flow** → diagnosing an information problem where a money problem exists wastes a year
- **Monitor installed and nobody reads it** → pair every monitor with a public display and a named person who updates it
- **Winter closes the kitchens** → run ventilation messaging in October, not April
- **Chimney fitted where it blocks the cooking position** → it will be removed within a month; let the cook place it
- **Blaming households for burning waste with no collection service** → fix or demand the collection route first, or the ban is just a moral lecture`,
      milestones: `1. **Weeks 1–3** — fuel, ventilation and refill survey with simultaneous respiratory screening; baseline established
2. **Weeks 3–4** — monitors placed including one indoor; baseline readings recorded and displayed publicly
3. **Weeks 4–6** — open burning campaign; collection gaps identified and raised with the ULB or panchayat
4. **Weeks 6–10** — first 40–60 kitchen retrofits, designed with the cook in each home
5. **Week 10** — refill savings groups formed and first pooled purchase made
6. **Month 3** — first use-verification round; fix or replace what is not being used
7. **Month 6** — repeat monitoring and health screening; publish the comparison locally
8. **Month 12** — refill fund revolving without external input; retrofit programme extended to the next cluster`,
    },
    facets: {
      'settlement-adaptation': {
        v: 1,
        intro:
          'The ranking — kitchen, then surroundings, then ambient — holds everywhere. Which of the three is actually your problem does not.',
        rows: [
          {
            settlements: ['mega-city'],
            text: 'Ambient dominates and almost no household controls it. The workable asks are construction-site dust compliance (covered loads, screening, sprinkling), no-idling at school gates and outside hospitals, and a written protocol so schools move activity indoors on severe days by rule rather than by whoever is on duty. Resist buying classroom purifiers before the gate is clear of idling engines.',
          },
          {
            settlements: ['mega-city', 'large-city'],
            text: 'Households cannot seal against outdoor air, so the honest gains are collective: end open waste burning, green and damp the dustiest corridor, and hold the ULB to its National Clean Air Programme milestones against published dates rather than intentions.',
          },
          {
            settlements: ['large-city', 'small-city'],
            text: 'A mix of waste burning, roadside dust and traffic, with informal settlements still cooking on biomass a few streets from homes on piped gas. Ending open burning gives the fastest measurable gain; do not let the ambient conversation hide the kitchens inside the ward.',
          },
          {
            settlements: ['small-city', 'town'],
            text: 'LPG is common but the chulha survives for festivals, long-cooking meals and whenever the refill is late — so target the dual-use habit, not the connection. Almost every household here is already convinced; what they cannot find is ₹1,000 in one go.',
          },
          {
            settlements: ['town', 'village'],
            text: 'Winter is the crunch. Kitchens close up for warmth exactly when exposure peaks, and a family that is cold will shut a window it agreed to keep open. Run ventilation messaging in October and pair it with a warmth answer, or the message loses to the weather.',
          },
          {
            settlements: ['village'],
            text: 'Kitchen smoke is essentially the whole problem. Refill affordability, an improved cookstove where LPG genuinely will not stick, and a ventilated kitchen are the three levers — in that order of how much air they change.',
          },
          {
            settlements: ['village'],
            text: 'Where fuel is gathered rather than bought, cost arguments do not land at all: firewood is free at the point of use and the household is spending time, not money. A chimney retrofit and moving the fire out of the room people sleep in are the realistic wins, and both are worth doing whether or not the fuel ever changes.',
          },
          {
            settlements: ['village'],
            text: 'Distribution is the constraint no household can fix — a refill that means a day’s travel to the distributor will lapse however affordable it is. Route that through the panchayat and the gram sabha as a service complaint, not through another awareness session.',
          },
        ],
      },
      'age-participation': {
        v: 1,
        intro:
          'The exposure is concentrated — the woman who cooks and the infant held near the fire carry most of it — but the work is not, and it must not quietly become one more thing added to her day. Every band below has a job that takes load off the kitchen rather than putting it there.',
        rows: [
          {
            ages: ['kids'],
            actor: 'family',
            text: 'Notice and say when the kitchen is shut: a closed winter kitchen with a lit fire is the single most dangerous hour in this blueprint, and a child in the room is often the first to feel the eyes sting. Being the one who opens the window is a real job',
          },
          {
            ages: ['kids'],
            actor: 'individual',
            text: 'Play outside the kitchen while the fire is lit — under-fives carry the second-highest exposure in the house and the fix is mostly a habit about where the children are',
          },
          {
            ages: ['kids'],
            actor: 'community',
            text: 'Read the monitor and chalk the day’s number on the display board. A nine-year-old updating a public reading daily is more reliable than an adult who means to',
          },
          {
            ages: ['kids'],
            actor: 'community',
            text: 'Carry the no-burning message home from school — leaf and waste burning ends faster through children than through notices',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Run the fuel, ventilation and refill survey door to door, and ask who actually cooks rather than accepting the head of household’s answer',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Do the months 3 and 6 use-verification rounds — walk in, look at whether the chimney is sooted and the stove is warm, and record what is genuinely unused without softening it',
          },
          {
            ages: ['youth'],
            actor: 'family',
            text: 'Take over the fuel run. Where wood is gathered, a young adult doing the collection is the direct way to cut the hours a woman spends in smoke and on the path',
          },
          {
            ages: ['youth'],
            actor: 'individual',
            text: 'Handle the Ujjwala paperwork, the LPG booking and the subsidy that lands in the account only after the purchase — the digital step is where refills quietly lapse in households where nobody is comfortable with the app',
          },
          {
            ages: ['adults'],
            actor: 'family',
            text: 'Cut the window or fit the chimney — and if you are not the person who cooks, build it where she says, not where it looks right. A chimney that blocks the cooking position is removed within a month',
          },
          {
            ages: ['adults'],
            actor: 'family',
            text: 'Set aside ₹250 a month rather than hunting ₹1,000 on refill day; and if you are the earner and not the cook, the refill is your line item, not hers',
          },
          {
            ages: ['adults'],
            actor: 'individual',
            text: 'Stop smoking indoors. In that room it dwarfs every other item in this blueprint, and it is the one exposure that costs nothing to remove',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Run the refill savings group and make the pooled purchase — cylinders bought from a common fund survive the month a household is short',
          },
          {
            ages: ['adults'],
            actor: 'government',
            text: 'ASHA and anganwadi workers already visit these homes for maternal and child health; adding the exposure question and a cough referral to that visit costs one minute and reaches the two people most affected',
          },
          {
            ages: ['seniors'],
            actor: 'family',
            text: 'Hold the fuel knowledge — which wood smokes least, how a kitchen was vented before it was walled in, where the fire used to sit. Older women in the house cooked in these rooms for decades and know what a retrofit will break',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Carry the no-burning norm through the gram sabha or RWA. Social enforcement of an open-burning ban moves on standing, and elders have it where a visiting NGO does not',
          },
          {
            ages: ['seniors'],
            actor: 'individual',
            text: 'Get the persistent cough screened instead of treating it as age. Existing lung disease makes the 60+ band the group for whom a vented kitchen changes the most, and the least likely to ask for it',
          },
          {
            ages: ['youth', 'adults'],
            actor: 'community',
            text: 'Chase the waste collection route before enforcing the burning ban — a household with no collection service is not choosing to burn, and blaming it is a moral lecture with no exit',
          },
        ],
      },
      'appropriate-technology': {
        v: 1,
        intro:
          'This is the rare blueprint where the best technology is masonry. A window and a chimney move more air than anything with a plug, and the test every item below has to pass: does it survive the grant ending, does it work without a smartphone, and does it cost less than the year of refills it is competing with?',
        rows: [
          {
            text: '**A window, or a gap left in the wall (₹0–₹1,500)** — cutting an opening opposite the cooking position is the highest-yield rupee in this blueprint. No device, no maintenance, nothing to fail. Where the wall cannot be cut, a removable panel or an unsealed roof gap does most of the same work',
          },
          {
            text: '**A chimney or smoke hood over the cooking area (₹1,200–₹3,500 installed)** — a metal hood and flue vented through the wall or roof. Locally fabricable by any sheet-metal worker, repairable in the same village, and it belongs to the household outright. Let the cook place it or it comes down within a month',
          },
          {
            text: '**Moving the fire out of the sleeping room (₹0)** — a verandah, a lean-to or a separate cooking shed. The single change with no purchase attached, and in gathered-fuel households where cost arguments do not land at all, often the only one available',
          },
          {
            text: '**An improved biomass cookstove (₹1,500–₹4,000)** — worth it only where LPG genuinely will not stick. Insist on a locally repairable model with spares available in the block; the sector’s long history is of stoves delivered, photographed and stacked in a corner because nobody could fix the grate',
          },
          {
            text: '**A refill savings group and a passbook (₹0)** — the mechanism that decides whether the chulha comes back is a ₹250-a-month set-aside recorded in a notebook. No app has ever outperformed a passbook here, and the notebook keeps working when the phone is sold',
          },
          {
            text: '**A low-cost PM2.5 monitor (₹4,000–₹15,000)** — buy one indoor and one ambient rather than five ambient. Choose a model that displays the number on the device itself and logs to an SD card or over local WiFi; the kitchen reading is what changes minds, and it has to be readable by someone standing in the kitchen',
          },
          {
            text: '**A chalk display board (₹500)** — pair every monitor with a public board and a named person who writes the number daily. An unread monitor is a purchase, not a measurement',
          },
          {
            text: '**LPG booking by IVR or missed call (₹0)** — the distributor’s phone booking works from a feature phone and from a shared handset. Where nobody in the house is comfortable with the app, this is the difference between a refill that happens and one that lapses',
          },
          {
            text: '**Avoid consumer air purifiers.** A ₹15,000 purifier plus ₹3,000 a year in filters costs more than a full year of cylinders, and it cannot clean a room that does not seal. Buying one for a household still cooking on biomass treats the exhaust and leaves the fire burning',
          },
          {
            text: '**Avoid proprietary sensor networks sold on subscription.** The dashboard goes dark the month the grant ends, the historical readings leave with the vendor, and the locality is left unable to prove its own baseline. If the data does not export to a CSV you hold, it is not your data',
          },
          {
            text: '**Avoid “smart” stoves and connected cylinders that need an app and a paired account.** They add a smartphone, an account and a support line to a device whose whole job is to burn cleanly, and they fail in exactly the households — shared handset, patchy 4G, no email address — this blueprint exists to serve',
          },
        ],
      },
    },
  },

  // ===========================================================================
  // 5. Digital fraud
  // ===========================================================================
  {
    slug: 'digital-fraud-shield',
    title: 'Digital Fraud Shield',
    tagline: 'Cut the loss window on UPI, OTP and “digital arrest” scams from days to minutes',
    summary:
      'India runs the world’s largest real-time payments system and fraud has scaled with it, but almost nothing is actually hacked — people are talked into authorising the transfer themselves. Two things make it worse than the loss: money moves through mule accounts within minutes, so a next-morning report is already too late, and shame keeps victims silent so the same script works on the next house that week. This blueprint compresses time-to-report, teaches one rule instead of ten tips, and builds a no-shame reporting culture around a trained local helper.',
    stepsIntro:
      'About 45 days from the first session to a locality that reports within the hour instead of the next week:',
    steps: [
      'Map who is being targeted and how, by asking quietly — a bank correspondent, a post office and two shopkeepers will describe the local scripts within a week.',
      'Put 1930 and cybercrime.gov.in on every notice board, and into people’s phones during sessions rather than onto a leaflet they will lose.',
      'Recruit and train 4–6 volunteer helpers who can sit with a victim and file the complaint within the same hour.',
      'Run the first session at the bank correspondent point, panchayat office or RWA hall, teaching one hard rule rather than ten forgettable tips.',
      'Set up an alert channel that names the scam script and never the victim, and agree the no-shame rule out loud, in front of everyone.',
      'Once the group is trusted, hold a survivor-led session — anonymous, method only. It converts more people than any lecture will.',
      'Track time-to-report every month. That number, not attendance, tells you whether any of this is working.',
    ],
    domains: ['safety', 'governance', 'livelihood'],
    materials: [
      'One-rule card (“hang up and call back”) printed in the local language',
      'Helper training module and assisted-complaint checklist',
      'Notice-board kit for 1930, cybercrime.gov.in and Sanchar Saathi',
      'Fraud-alert channel template (WhatsApp or physical board)',
      'Session flip-chart with the current local scam scripts',
    ],
    durationDays: 45,
    costMin: 10000,
    costMax: 50000,
    volunteers: 6,
    sections: {
      'problem-understanding': `India runs the world’s largest real-time payments system, and fraud has scaled alongside it. The mechanics are boringly consistent: create urgency, isolate the target, and get them to authorise the transfer themselves. Almost nothing is hacked — people are talked into it.

The recurring patterns:

- **OTP and KYC** — "your account will be blocked today", followed by a code read aloud
- **Screen sharing** — a helpful "support agent" who asks you to install a remote-access app
- **Digital arrest** — a video call from a fake police or agency officer who keeps the target on the line for hours, deliberately cut off from anyone who would say "this is a scam"
- **Job, loan and investment** — an advance fee, or an app that lends small and harasses hard
- **Scheme and pension "verification"** — the rural variant, often arriving through an agent the household already trusts

Two things make this worse than the loss itself. **Speed** — money moves through mule accounts within minutes, so a report filed the next morning is usually too late to freeze anything. And **shame** — victims blame themselves, tell nobody, and the identical script works on the next house that week.

Most affected: elders living alone, first-time smartphone and UPI users, students chasing part-time work, and anyone whose banking runs through an intermediary.`,
      'vision-and-goals': `A locality where the average time between "something feels wrong" and a filed complaint is measured in minutes, and where saying you were defrauded costs you no standing at all.

First-year goals:

- Median time-to-report under 60 minutes for cases the helpers touch
- 4–6 trained helpers who can file an assisted complaint the same hour, known by name
- 1930 saved in the phones of every session attendee, checked on the spot rather than assumed
- A monthly alert channel running that names scripts and never victims
- At least one survivor-led session held, and a visible drop in repeat success of the same local script`,
      'solution-design': `Three ideas do the work. **The golden hour** — reporting to 1930 or cybercrime.gov.in inside the first hour is the difference between a freeze and a write-off, so the locality’s real job is compressing time-to-report, not raising general awareness. **A no-shame rule** — fraud is engineered by professionals, and the response must never be "how did you fall for that", because shame is precisely what keeps the next victim quiet. And **one hard rule instead of ten tips** — nobody recalls a ten-point list under pressure, but "no OTP, no screen sharing, no payment while someone is on the call — hang up and call back on a number you looked up yourself" survives contact with a scammer.

The adaptation by place size is its own section below, and so is the age-by-age participation ladder.`,
      'theory-of-change': `- **Inputs** — trained local helpers, a known helpline, an alert channel, and a stated no-shame norm
- **Activities** — sessions at trusted points, assisted complaint filing, script alerts, survivor-led sessions
- **Outputs** — helpers trained, complaints filed within the hour, alerts issued, 1930 saved in phones
- **Outcomes** — time-to-report falls; freezes succeed more often; the same local script stops working repeatedly
- **Impact** — fraud stops being a private humiliation and becomes a thing the locality talks about openly and defeats faster

The chain breaks at shame. Every other component can be in place, and if disclosure carries social cost the reports still arrive a week late.`,
      beneficiaries: `- **Primary** — elders living alone, first-time UPI users, students targeted by job scams, and households whose banking runs through an agent
- **Secondary** — the whole locality, because a script that stops working on one house stops being run in that area; bank correspondents, who are otherwise blamed for frauds they did not commit; families, who avoid the debt spiral that follows a large loss

Participation is shaped by protecting identity absolutely. Alerts describe methods and never people, survivor sessions are anonymous and by invitation only, and no helper ever discusses a case outside the reporting process. The single fastest way to kill this blueprint is one identifiable victim in a WhatsApp group.`,
      'roles-and-team': `Every rung below can start without waiting for the one above it.

### What one person can do

- Never share an OTP, and never install an app that someone on a call asked you to install
- Hang up and call back on a number you looked up yourself — no genuine officer or bank will object
- Save 1930 in your phone today, before you need it
- If you are hit, report inside the hour and tell one person; speed and disclosure are the only two things that help

### What a family can do

- Talk about money with elders weekly, and make it explicitly safe to report a mistake — the no-shame rule starts at home
- Agree a two-person rule for any transfer above a threshold you set together
- Set transaction limits and turn on alerts on elders’ accounts *with* them, not behind them
- Practise "hang up and call back" out loud once, so it is a reflex rather than advice

### What a local community can do

- Run a fraud-alert board or channel that names the scam script and never the victim
- Hold a monthly session at the bank correspondent point, panchayat office or RWA hall
- Invite survivors to describe the method anonymously — the most persuasive session you will ever run
- Keep a named helper who will sit with someone and file the 1930 complaint the same hour

### What an NGO can do

- Train the volunteer helpers and run an assisted-complaint help desk
- Keep local pattern data and warn early when a new script starts circulating
- Handle the follow-up with banks and police, which is where most complaints quietly die
- Provide counselling support for loan-app harassment cases, which carry real self-harm risk

### What CSR can do

- Fund the help desk and its volunteer training — a low-cost, high-return line
- Bring bank and fintech partners in to run sessions and to speed up the freeze process
- Run the same training for employees and their families; salaried workforces are heavily targeted
- Support legal aid for recovery cases that go beyond a single complaint

### What government can do

- Make 1930 and cybercrime.gov.in known at every bank correspondent point, post office and panchayat notice board
- Resource the district cyber cell so complaints are worked rather than merely filed
- Run Sanchar Saathi awareness for fraudulent connections and lost handsets
- Hold banks to the grievance escalation timelines they already publish`,
      funding: `The cheapest blueprint in this set, because it is almost entirely training and convening. ₹10,000–₹50,000 for a locality’s first year:

- **Helper training** — ₹4,000–₹12,000 for a batch of 6
- **Printing** — one-rule cards, notice-board kits, session flip-charts: ₹3,000–₹10,000
- **Help-desk running costs** — a table at a trusted point, data and calls: ₹0–₹18,000
- **Survivor-session and outreach costs** — ₹2,000–₹8,000

Where it comes from: CSR from a bank or fintech partner is the obvious first ask and usually the easiest yes in this list; panchayat or RWA funds cover printing and space; the district cyber cell will often supply material and a speaker at no cost. If money is genuinely unavailable, run it anyway — a trained helper with a phone and a notice board is most of the value.`,
      'risks-and-mitigations': `- **A victim is identified in the alert channel** → kills disclosure locality-wide and permanently; alerts name scripts, never people, and the rule is stated at every session
- **Ten tips instead of one rule** → nothing is recalled under pressure; teach one rule and repeat it unchanged
- **Helpers handling money or credentials** → they never touch an account, a card or an OTP; they help file, and nothing else
- **Awareness sessions with no reporting capability** → knowing the scam does not freeze the money; the helper and the hour are the point
- **Loan-app harassment treated as only a financial matter** → it carries genuine self-harm risk; agree a counselling referral before you start
- **Complaint filed and then dropped** → most die at follow-up, so assign the follow-up when the complaint is filed
- **A trusted local agent turns out to be the fraudster** → have a route that does not run through the agent, and never make the correspondent point the only channel
- **Session teaches fear and people simply stop using UPI** → the goal is confident use, not withdrawal; that outcome hurts the same households hardest`,
      milestones: `1. **Week 1** — local scripts mapped by asking the bank correspondent, post office and shopkeepers
2. **Week 2** — 4–6 helpers recruited; 1930 and cybercrime.gov.in posted at every notice board
3. **Week 3** — helper training complete, including a practice complaint filed end to end
4. **Week 4** — first session at the bank correspondent point or panchayat hall; 1930 saved in attendees’ phones on the spot
5. **Week 5** — alert channel live with the no-shame rule stated publicly
6. **Week 6** — first assisted complaint filed within the golden hour and logged
7. **Month 3** — survivor-led anonymous session held; time-to-report reviewed
8. **Month 6** — median time-to-report published; repeat-success of local scripts assessed and the training updated`,
    },
    facets: {
      'settlement-adaptation': {
        v: 1,
        intro:
          'The script changes with the place, and so does what stands between a loss and a filed complaint. The golden hour is the same everywhere; what threatens it is not.',
        rows: [
          {
            settlements: ['mega-city'],
            text: 'High-value and high-sophistication: digital arrest, investment and trading fraud, and job scams aimed at graduates. The binding constraint here is not knowledge — it is embarrassed professionals reporting late, because a salaried adult who lost ₹8 lakh has more standing to protect than an unemployed one. State the no-shame rule at work, not only at home.',
          },
          {
            settlements: ['mega-city', 'large-city'],
            text: 'Loan-app harassment and KYC-update scams dominate. The harassment is a mental-health emergency, not only a financial one — agree a named counselling referral (Tele-MANAS 14416, round the clock) before the first session, because a complaint number is no answer to a caller threatening to message your contact list.',
          },
          {
            settlements: ['large-city', 'small-city'],
            text: 'The district cyber cell is reachable in person, which most localities never use. Take one helper there before you need it, learn what a workable complaint looks like, and put a name and a desk behind the acknowledgement number — follow-up is where most complaints quietly die.',
          },
          {
            settlements: ['small-city', 'town'],
            text: 'First-generation smartphone banking with agent-mediated accounts, where the fraud often arrives through a familiar face. Keep one reporting route that does not run through the agent, and never make the correspondent point the only channel.',
          },
          {
            settlements: ['town', 'village'],
            text: 'The target is a pension, a scheme payment or a crop-sale receipt, and the phone is frequently shared — so the person defrauded may not be the account holder, and the two of them may not be speaking about it. Anchor the response at the bank correspondent point and the panchayat, and ask both people what happened.',
          },
          {
            settlements: ['village'],
            text: 'Connectivity and distance make reporting itself the binding constraint. Pre-agree, by name, who has the smartphone, the data pack and the confidence to file within the hour — and where they will stand to get signal. That one arrangement is worth more than a year of awareness sessions.',
          },
          {
            settlements: ['village'],
            text: 'Seasonal cash — a harvest payment, a wedding, a remittance from a migrated family member — is when the scripts arrive. Time the sessions to the weeks money lands, and put the alert on the gram sabha agenda rather than only in a WhatsApp group half the village is not in.',
          },
        ],
      },
      'age-participation': {
        v: 1,
        intro:
          'Everybody has a job here, and none of them is being supervised. The people most targeted are the people most likely to stay silent, so the ladder is built to break silence rather than to add another watcher.',
        rows: [
          {
            ages: ['kids'],
            actor: 'family',
            text: 'Carry the one hard rule home and say it out loud at dinner: no OTP, no screen sharing, no payment while someone is on the call — hang up and call back on a number you looked up yourself. A ten-year-old repeating it is more effective than a poster',
          },
          {
            ages: ['kids'],
            actor: 'family',
            text: 'Save 1930 in every handset in the house, including the elders’ feature phones, and check it dials. Children do this in minutes; adults keep meaning to',
          },
          {
            ages: ['kids'],
            actor: 'community',
            text: 'Draw and hand out the one-rule cards at the session. A card given by a child gets kept; a leaflet given by a volunteer gets folded into a pocket and lost',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Train as a helper and file the assisted complaint on cybercrime.gov.in inside the golden hour — youth are the natural workforce for this because they already have the phone, the data pack and the confidence to sit through the form without giving up halfway',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Own the follow-up you filed. Keep the acknowledgement number, chase the bank against its own published grievance timeline, and log the outcome. Most complaints die here, not at filing',
          },
          {
            ages: ['youth'],
            actor: 'individual',
            text: 'You are a target too, and a different one: advance-fee job offers, "registration charges", commission tasks and part-time work scams. No genuine employer takes money from you. Report the posting even when you did not pay',
          },
          {
            ages: ['youth'],
            actor: 'community',
            text: 'Run the alert channel to the discipline it needs — name the script, never the person, never a screenshot with a name in it. One identifiable victim ends disclosure in that locality permanently',
          },
          {
            ages: ['youth'],
            actor: 'family',
            text: 'Sit *with* a grandparent and set transaction limits and alerts on their account together, in their name, at their pace. Doing it behind them turns you into one more person deciding about their money without asking',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Hold the monthly session at the bank correspondent point, panchayat office or RWA hall, and state the no-shame rule out loud in front of everyone before teaching anything else',
          },
          {
            ages: ['adults'],
            actor: 'family',
            text: 'Agree a two-person rule for any transfer above a threshold the household sets together — and apply it to yourself first. A rule only elders must follow is a restriction, not a safeguard',
          },
          {
            ages: ['adults'],
            actor: 'individual',
            text: 'If it happened to you, say so among peers. An earning adult in their forties admitting a loss demolishes the idea that this only happens to the gullible — which is the belief keeping everyone else quiet',
          },
          {
            ages: ['adults'],
            actor: 'community',
            text: 'Be the named person who owns the counselling referral for loan-app harassment cases and nothing else. That route carries genuine self-harm risk and cannot be improvised at 11pm',
          },
          {
            ages: ['seniors'],
            actor: 'individual',
            text: 'If you were defrauded, call 1930 yourself, within the hour. You do not need your children’s permission and you do not need to explain how it happened first — reporting is a transaction, not a confession. The people who wrote that script do this professionally, full time',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Speak at a survivor-led session, anonymously and about method only. An elder describing how the fake officer kept them on the call for three hours converts a room that no lecture will reach',
          },
          {
            ages: ['seniors'],
            actor: 'community',
            text: 'Be a helper yourself. A retired person sitting at the correspondent point through banking hours is present at exactly the moment a fraud is noticed — and a peer is far easier to tell than someone’s grandson',
          },
          {
            ages: ['seniors'],
            actor: 'family',
            text: 'Ask for the two-person rule as your own decision and say who your second person is. A safeguard you chose is one you will use; one imposed on you is one you will work around quietly',
          },
          {
            ages: ['adults', 'seniors'],
            actor: 'family',
            text: 'When someone in the house reports a loss, the first sentence matters more than everything after it. It is never "how did you fall for that" — it is "when did it happen, and do you have the message". Shame costs the freeze',
          },
        ],
      },
      'appropriate-technology': {
        v: 1,
        intro:
          'The rails that actually stop a fraud in India are free and run by the government. Almost everything sold as "fraud protection" is a subscription in front of a helpline that costs nothing. The test: does it work on a ₹6,000 Android over intermittent 4G, does it keep working after the grant, and does it avoid taking data from people who were just robbed?',
        rows: [
          {
            text: '**1930** — the national cybercrime and financial-fraud helpline. Free, round the clock, works from a feature phone, no app and no data. This is the golden hour. Save it into attendees’ phones during the session and press dial to check it connects — an unsaved number on a leaflet has never frozen a rupee',
          },
          {
            text: '**cybercrime.gov.in** — the complaint of record, free, no app to install. The acknowledgement number is what a bank will actually act on. File the short version inside the hour on whatever handset is nearest and add detail later; a complete complaint filed tomorrow is worth less than a thin one filed now',
          },
          {
            text: '**Sanchar Saathi (sancharsaathi.gov.in)** — free government portal. Check which mobile connections stand in your name and disconnect the ones that do not (TAFCOP), block a stolen handset across every network (CEIR), and report a fraud call or SMS. Nothing to install, nothing to pay',
          },
          {
            text: '**DND and 1909** — TRAI’s Do Not Disturb registration plus reporting spam calls and SMS to 1909, both free. This does not stop a determined fraudster, but it cuts the ambient volume of pitches enough that an unknown caller stops feeling normal',
          },
          {
            text: '**A printed one-rule card, about ₹2–₹3 each** — works with no device at all, in any power cut, for anyone who cannot read a screen. The one-rule card and the notice board are the only two things in this blueprint that never stop working',
          },
          {
            text: '**The notice board at the correspondent point, post office or panchayat office** — no device, no data, no permission needed, and it reaches the households that are not in any WhatsApp group. Refresh it monthly with the current local script',
          },
          {
            text: '**One shared helper handset** — a ₹6,000 Android with a ₹250-a-month data pack, held by whichever helper is on duty, beats asking six volunteers to spend their own data filing other people’s complaints. Budget it as a running cost, not a gift',
          },
          {
            text: '**The bank or UPI app’s own transaction limits and alerts** — free, already installed, and the only monitoring in this blueprint. Set them with the account holder sitting there, in their name, at a threshold they chose',
          },
          {
            text: '**Avoid paid "antivirus" and "fraud protection" subscriptions sold door to door**, typically ₹1,500–₹3,000 a year. Nothing here is hacked — people are talked into authorising the transfer — so there is no malware for the product to catch. Several of these doorstep sales are themselves the fraud',
          },
          {
            text: '**Avoid any app that demands SMS-read permission**, whatever it claims to do. That permission is the OTP. A legitimate app does not need to read your messages, and an app installed at the request of someone on a call is the scam itself in almost every case',
          },
          {
            text: '**Avoid anyone charging a fee to recover defrauded money** — a "cyber recovery agent", a lawyer promising a guaranteed freeze, a caller who somehow already knows you were hit. This is the commonest second fraud in India and it works because the victim is desperate. 1930 and cybercrime.gov.in cost nothing, and nobody can promise recovery',
          },
        ],
      },
    },
  },
];

// =============================================================================
// INSERT
// =============================================================================

function methodology(b: Blueprint): string {
  const steps = b.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  return `${b.stepsIntro}\n\n${steps}`;
}

async function ensureEditorialProfile(sql: postgres.Sql) {
  // Defensive — the profile normally already exists from another editorial
  // seed. Untargeted DO NOTHING skips a unique violation on either id or
  // username. profiles.id FKs to auth.users, so this only succeeds where that
  // row already exists (every environment we seed into).
  await sql`
    insert into public.profiles (id, username)
    values (${EDITORIAL_AUTHOR_ID}, 'editorial')
    on conflict do nothing
  `;
}

async function insertBlueprint(sql: postgres.Sql, b: Blueprint, i: number) {
  const id = blueprintId(i);

  await sql`
    insert into public.content (
      id, type, slug, author_id, source_lang, source_modality,
      visibility, moderation_state, is_editorial, tags_cache
    ) values (
      ${id}, 'solution_blueprint', ${b.slug}, ${EDITORIAL_AUTHOR_ID}, 'en', 'text',
      'public', 'visible', true, ${sql.array(b.domains)}
    )
    on conflict (slug) do nothing
  `;

  // An existing row may predate this seed's deterministic id, so resolve the
  // real id by slug before writing anything that references it.
  const [existing] = await sql<{ id: string }[]>`
    select id from public.content where type = 'solution_blueprint' and slug = ${b.slug}
  `;
  if (!existing) {
    // content.slug is unique across ALL content types, so if a problem or story
    // already holds this slug the insert above was a silent no-op and this
    // type-filtered select finds nothing. Falling back to the deterministic id
    // would point every dependent write at a row that does not exist and fail
    // on the FK halfway through a deploy. Fail here with the actual cause.
    throw new Error(
      `Blueprint '${b.slug}' resolved to no solution_blueprint row — the slug is probably taken by another content type.`,
    );
  }
  const contentId = existing.id;

  await sql`
    insert into public.content_i18n (content_id, locale, title, body_md)
    values (${contentId}, 'en', ${b.title}, ${b.summary})
    on conflict (content_id, locale) do update set
      title = excluded.title, body_md = excluded.body_md
  `;

  await sql`
    insert into public.solution_blueprint_details (
      content_id, tagline, methodology_md, materials_required,
      estimated_duration_days, estimated_cost_inr_min, estimated_cost_inr_max,
      estimated_volunteers_min, workflow_state, verified_by, verified_at, adopted_count
    ) values (
      ${contentId}, ${b.tagline}, ${methodology(b)}, ${sql.array(b.materials)},
      ${b.durationDays}, ${b.costMin}, ${b.costMax},
      ${b.volunteers}, 'active', ${EDITORIAL_AUTHOR_ID}, now(), 0
    )
    on conflict (content_id) do update set
      tagline = excluded.tagline,
      methodology_md = excluded.methodology_md,
      materials_required = excluded.materials_required,
      estimated_duration_days = excluded.estimated_duration_days,
      estimated_cost_inr_min = excluded.estimated_cost_inr_min,
      estimated_cost_inr_max = excluded.estimated_cost_inr_max,
      estimated_volunteers_min = excluded.estimated_volunteers_min,
      -- Re-running must not regress a row an editor has archived by hand.
      workflow_state = case
        when public.solution_blueprint_details.workflow_state = 'archived' then 'archived'
        else 'active'
      end,
      verified_by = coalesce(public.solution_blueprint_details.verified_by, excluded.verified_by),
      verified_at = coalesce(public.solution_blueprint_details.verified_at, excluded.verified_at)
  `;

  // Prose sections carry no structured data; faceted sections carry both, with
  // the markdown generated from the rows.
  type SectionRow = {
    key: string;
    body: string;
    /** `{}` for plain prose; the validated facet payload for the three P4.17 sections. */
    data: BlueprintFacetRowsV1 | Record<string, never>;
  };

  const sectionRows: SectionRow[] = Object.entries(b.sections).map(([key, body]) => ({
    key,
    body,
    data: {},
  }));

  for (const [key, rows] of Object.entries(b.facets ?? {})) {
    const parsed = blueprintFacetRowsV1.safeParse(rows);
    if (!parsed.success) {
      throw new Error(
        `[${SEED_NAME}] facet rows for '${key}' on '${b.slug}' failed validation: ${parsed.error.message}`,
      );
    }
    sectionRows.push({
      key,
      body: facetRowsToMarkdown(parsed.data, FACET_GROUPING_BY_SECTION[key as FacetedSectionKey]),
      data: parsed.data,
    });
  }

  for (const { key, body, data } of sectionRows) {
    const position = SECTION_POSITIONS[key];
    if (position === undefined) {
      throw new Error(`Unknown section key '${key}' on blueprint '${b.slug}'`);
    }
    await sql`
      insert into public.blueprint_sections (
        blueprint_content_id, section_key, block_kind, body_md, data,
        status, is_premium, position, created_by
      ) values (
        ${contentId}, ${key}, 'prose', ${body}, ${sql.json(data)},
        'complete', false, ${position}, ${EDITORIAL_AUTHOR_ID}
      )
      on conflict (blueprint_content_id, section_key) do update set
        body_md = excluded.body_md, status = excluded.status,
        data = excluded.data,
        position = excluded.position, is_premium = excluded.is_premium
    `;
  }
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var required');
  }

  const sql = postgres(databaseUrl);

  try {
    await ensureEditorialProfile(sql);

    let count = 0;
    for (let i = 0; i < BLUEPRINTS.length; i++) {
      const b = BLUEPRINTS[i]!;
      await insertBlueprint(sql, b, i);
      // Count BOTH prose and faceted sections. Reporting only `b.sections`
      // under-states what was written and reads like the facets silently failed.
      const prose = Object.keys(b.sections).length;
      const faceted = Object.keys(b.facets ?? {}).length;
      console.info(
        `[seed] blueprint upserted: ${b.slug} (+${prose} prose, +${faceted} faceted sections)`,
      );
      count += 1 + prose + faceted;
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${count})
      on conflict (seed_name) do update set
        ran_at = now(),
        ran_by = excluded.ran_by,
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
    const manifestPath = path.join(manifestDir, `blueprints-locality-lens.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: count,
          blueprints: BLUEPRINTS.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${BLUEPRINTS.length} blueprints. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

// Same guard as pilot-geographies-v2: importing this module (from a test)
// must not connect to a database or run the seed.
const isMainModule =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMainModule) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
