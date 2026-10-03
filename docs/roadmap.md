# SevaPremi — Roadmap

> Public-facing roadmap. For team and external sharing. Companion to
> [approach.md](approach.md) and [architecture.md](architecture.md).
>
> Version 0.1 · April 2026

---

## Launch Principle

> **Every phase ships every feature area** — interactive where built,
> polished "Coming Soon" with waitlist where not.
>
> The data model for deferred features is created up-front, so we never
> migrate under launch pressure.

This means the site looks and feels like a finished product on day one,
while depth lands behind the scenes.

---

## Phase 0 — Foundation (Week 1)

**Goal:** a repo and a story.

- [ ] Git repo, pnpm workspaces, TypeScript, ESLint, Prettier
- [ ] `CLAUDE.md` with build rules (RLS-first, typed end-to-end, small
      PRs)
- [ ] Design system — Tailwind + shadcn/ui, tokens, logo usage, voice
- [ ] Shareable docs: `approach.md`, `architecture.md`, `data-model.md`,
      `roadmap.md`
- [ ] Vercel + Supabase + Cloudflare accounts created
- [ ] Sentry + PostHog projects created
- [ ] CI skeleton: typecheck, lint, test, migration-dry-run

**Exit:** a team member or investor can clone the repo, read four docs,
and understand both what we are building and how.

---

## Phase 1 — Directory MVP ← the Launch (Weeks 2–5)

**Goal:** a national, SEO-complete civic directory that feels alive.

- [ ] Full Drizzle schema migrated, RLS policies applied
- [ ] Seed: states, districts, talukas, wards, pincodes (LGD + India
      Post), categories (3-level), tags, SDGs, government schemes
- [ ] Public pages (all SEO-complete — canonical, JSON-LD, hreflang,
      sitemap):
  - [ ] Problems (list + detail)
  - [ ] Localities (list + detail)
  - [ ] Stakeholders (list + detail)
  - [ ] Solutions (list + detail)
  - [ ] Schemes (list + detail)
- [ ] Search (Postgres FTS + trigram), filters (category, locality,
      stakeholder, SDG)
- [ ] Admin CMS for staff + Saathis to seed / curate content
- [ ] Coming Soon surfaces with waitlist capture:
  - [ ] Missions
  - [ ] Action Circles
  - [ ] Wallet
  - [ ] AI Copilot
  - [ ] Voice intake
- [ ] Sitemaps, robots.txt, canonical, Lighthouse budget green
- [ ] English + Hindi live; Bhashini pipeline deployed in "beta"
- [ ] Analytics event map defined and firing

**Exit:** sevapremi.com is live, indexed, and ranks for seeded
category × locality combinations.

---

## Phase 2 — Accounts, Profiles, Follows (Weeks 6–7)

**Goal:** turn visitors into members.

- [ ] Auth: mobile OTP (MSG91) + Google + email magic link (Resend)
- [ ] Multi-profile per user; multi-role per profile
- [ ] Organization records + invite-to-org flow
- [ ] Follows: problem / locality / mission / profile / organization
- [ ] Personalised home feed
- [ ] Invite + referral tracking (growth loop live)
- [ ] DPDP scaffolding: `/account/export`, `/account/delete`

**Exit:** a user can sign up, build a profile, follow things, and invite
friends.

---

## Phase 3 — Missions + Action Circles (Weeks 8–11)

**Goal:** the core loop lives.

- [ ] Change Leader onboarding
- [ ] Mission → Action Circle → Project → Milestones → Tasks
- [ ] Supabase Realtime activity stream inside Circles
- [ ] Public mission page with progress (transparency surface)
- [ ] Rich seeding in pilot localities:
  - Spiritual/intentional: Auroville, Tiruvannamalai, Dharamshala, Bir
  - Northeast: Guwahati + selected districts in Meghalaya, Nagaland
  - Rural: Patdi Block, Surendranagar (Gujarat)
  - Metros: selected wards in Bangalore, Pune, Mumbai
  - Tier-2: one of Indore / Jaipur / Coimbatore (founder to pick)
- [ ] First 5–10 Saathis onboarded with KPIs

**Exit:** three pilot localities each have a live Mission in flight.

---

## Phase 4 — Membership Wallet + Donation Referrals (Weeks 12–14)

**Goal:** revenue online, donations discoverable, custody boundaries
crystal-clear.

- [ ] Razorpay integration for **SevaPremi's own membership collection**
- [ ] Membership tiers per stakeholder kind
- [ ] Per-profile membership ledger; platform revenue wallet
- [ ] Donation referral flow: mission pages surface the NGO's _own_
      payment page (or embedded Razorpay Route where the NGO is payee)
- [ ] Webhook ingestion for donation referral confirmations (where the
      NGO partner reports back)
- [ ] Public social-proof counters per mission (labelled "reported")
- [ ] T&Cs + every donate CTA names the legal payee explicitly

**Exit:** paying members exist; the first donation referrals are
tracked without SevaPremi touching the funds.

---

## Phase 5 — Solution Blueprints + Domain Experts (Weeks 15–16)

**Goal:** institutional learning compounds.

- [ ] Domain Expert onboarding + vetting
- [ ] Template authoring UI (Markdown + structured fields)
- [ ] Versioning, review, publish flow
- [ ] Clone-template-into-project flow for Change Leaders / Saathis
- [ ] Public template library pages (SEO gold)
- [ ] 20+ templates seeded across top 10 problem categories

**Exit:** a Saathi in Pune can clone a template proven in Bangalore in
under two minutes.

---

## Phase 6 — AI Copilot + Voice + Deeper Multilingual (Weeks 17–20)

**Goal:** the platform becomes genuinely friction-less in Indian
languages.

- [ ] Saathi copilot (agentic) live in pilot localities with human-accept
      gates enforced
- [ ] Voice intake for problems + mission updates (Bhashini ASR)
- [ ] Five additional languages rolled out in stages: Tamil, Marathi,
      Gujarati, Assamese + one more
- [ ] Machine-translated content badging + human-edit flow
- [ ] Moderation agent live

**Exit:** a farmer in Patdi can file a real problem by voice in Gujarati
and see it appear in the directory within a minute.

---

## Phase 7 — Trust, Compliance, Impact Hardening (Weeks 21–22)

**Goal:** earn the credibility to scale.

- [ ] Moderation queue depth + SLA dashboards
- [ ] Appeals process live + documented
- [ ] DPDP alignment audit; consent receipts, export, delete tested
- [ ] Impact framework: per-mission KPIs, SDG rollups, public impact
      ledger
- [ ] Saathi verification badges
- [ ] NGO onboarding checklist + public status flags
- [ ] Governance council + published platform policy

**Exit:** SevaPremi can be pitched confidently to corporate CSR teams
and government bodies.

---

## Deferred — Mission model completion (not scheduled; no code yet)

**Decided 03 Aug 2026.** A **Mission** is the programme-level entity. It can
link to **both Problems and Solution Blueprints**. There is no such thing as
a "Mission Circle" — that term names no entity and is to be retired wherever
it appears.

The four entities, stated once so they stop drifting:

| Entity                 | Role                                                         | Table                 |
| ---------------------- | ------------------------------------------------------------ | --------------------- |
| **Problem**            | what is broken                                               | `content` (`problem`) |
| **Solution Blueprint** | the reusable method — the _class_                            | `content` + sidecar   |
| **Action Circle**      | a group running a Blueprint in one Locality — the _instance_ | `action_circles`      |
| **Mission**            | the programme above them; spans Blueprints and Problems      | `missions`            |

### What already exists

- `missions` — with `primary_solution_blueprint_id`
- `mission_solution_blueprints` — M:N Mission ↔ Solution Blueprint
- `action_circles.mission_id` — Circles roll up to a Mission (no DB FK; missions
  were on-ship at the time)

### What is missing

- **Mission ↔ Problem link.** `missions.problem_count` is a counter with no link
  table behind it. `action_circle_problems` links _Circles_ to Problems, not
  Missions. A `mission_problems` table is **not in the v2 freeze ledger**, so it
  is beyond-freeze and **requires an ADR before any code** (see
  [db-v2/freeze-review.md](db-v2/freeze-review.md)).
- **Public Mission surfaces** — no `/missions` detail work is in scope yet.

### Documentation debt to clear with this work

The help system still carries ~21 references to "Mission Circle", including a
whole `/help/mission-circle` article whose opening blockquote wrongly asserts
that the platform "converged on Mission Circle" and that _Action Circle_ is the
legacy term. It is the reverse: Action Circle is what ships. That article should
be rewritten — or split into **Mission** and **Action Circle** — as part of this
work, not before it, because the correct split depends on the decisions above.

---

## Post-Launch Themes (not yet scheduled)

- Mobile apps (React Native or Flutter) — only after web converts well
- Partnerships with DigiLocker, Aadhaar eKYC, UPI, ONDC
- Grievance redressal formal workflow with SLA timers
- Insurance layer for volunteers on physical-action missions
- Programmatic SEO expansion (pincode × top-category pages)
- Typesense migration for search once latency or relevance demands it
- Internationalisation beyond India (diaspora-led missions)

---

## How This Roadmap Is Maintained

- This file is the public-facing mirror. Internal tracking lives in our
  project management tool with more detail.
- Every phase starts with its own plan file (same Plan-Mode workflow
  used for the top-level plan).
- Every phase closes with a short retrospective appended here.
