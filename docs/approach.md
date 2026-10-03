# SevaPremi.com — Approach

> **A shareable document for team members, collaborators, and investors.**
>
> Version 0.1 · April 2026 · Contact: ajay@10xgrowth.com

---

## 1. Why SevaPremi

India does not lack problems and it does not lack people willing to help. What
it lacks is the **connective tissue** — a single place where the person with a
problem, the person with a skill, the person with money, the domain expert,
and the government scheme that already exists can find each other, agree on
what to do, and actually do it.

Today that tissue is fragmented across WhatsApp groups, NGO websites, CSR
portals, RWA mailing lists, crowdfunding sites, and government data that no
citizen ever sees. The result: **solvable problems stay unsolved because
solving them takes more coordination effort than the solution itself.**

SevaPremi is the platform that removes that coordination tax.

---

## 2. The Platform — One Line

> SevaPremi is India's hyperlocal problem-solving platform where every kind
> of stakeholder — citizens, institutions, funders, government, and the
> diaspora — can discover an unsolved problem, adopt one, and solve it
> together through structured Missions.

Think of it as: **LinkedIn × Change.org × GitHub**, grounded in Indian
localities, public data, and a trust-first design.

---

## 3. How a Problem Gets Solved — The Core Loop

```
    Discover → Adopt → Assemble → Execute → Evidence → Compound
       │        │         │          │          │          │
       ▼        ▼         ▼          ▼          ▼          ▼
    Directory  Change   Action     Projects   Public    Templates
    + Search   Leader   Circle     Milestones Ledger    + Replication
    + SEO      picks a  invites    Tasks      Impact    across
               Mission  members    Crowd-     scores    localities
                                   funding
```

1. **Discover.** A problem exists in the directory — either reported by a
   citizen, seeded from public data (census, government schemes, press), or
   surfaced by AI triangulation.
2. **Adopt.** A **Change Leader** (anyone — individual, school, society,
   NGO, government officer) picks a locality to transform or a cause across
   localities, and announces a **Mission**.
3. **Assemble.** The Mission spawns an **Action Circle**. Members join based
   on what they can contribute: time, skill, funds, influence, services.
   Each locality has one or more **SevaPremi Saathis** — our appointed local
   operators — to unblock the Circle.
4. **Execute.** The Circle runs real projects with milestones and tasks.
   Tasks include crowdfund-for-NGO, hire-vendor, run-event, document,
   volunteer. Where a domain expert has authored a **Solution Blueprint**,
   the Circle clones it into a ready-made project plan.
5. **Evidence.** Everything is public by default — activity stream, donation
   referrals, photos, outcomes. Transparency is the growth loop.
6. **Compound.** Successful missions become templates. Localities learn
   from each other. The platform's value compounds with every solved
   problem.

---

## 4. Who It's For — The Stakeholder Wheel

SevaPremi is designed to be the only platform where **every** civic
stakeholder has a first-class role, not just donors and NGOs.

| Stakeholder family     | Examples                                                                                                     | Primary role on SevaPremi                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| Individuals & Families | Citizens, Youth, Kids (with guardian)                                                                        | Report problems, join Circles, contribute time/skills |
| Community groups       | Clubs, RWAs, Housing Societies, Associations                                                                 | Adopt local problems, host Missions                   |
| Education              | Schools, Colleges, Universities                                                                              | Student-led Circles, campus-to-community programs     |
| Funders                | Individual donors, Family Offices, Philanthropy Funds, Donor Agencies, International Funds, NRIs, NRI Groups | Discover vetted NGOs + missions, fund directly        |
| Builders               | Startups, Service Providers, Innovators                                                                      | Offer services, pilot solutions, earn reputation      |
| Capital                | Social Impact Investors, Soft-Loan Providers, Financial Institutions                                         | Identify investable missions, deploy capital          |
| Government             | Central, State, Municipal, Ward offices                                                                      | Publish priorities, surface schemes, adopt missions   |
| Domain Experts         | Subject-matter specialists                                                                                   | Author Solution Blueprints, guide Circles             |
| SevaPremi Saathis      | Our appointed locality operators                                                                             | Activate + moderate their locality                    |

A single user on SevaPremi can wear **multiple hats** across multiple
profiles — e.g., a parent is an _Individual_, a _Family representative_,
and a _School donor_ all at once, each with its own reputation and history.

### 4a. Two account types — SevaSaathi & SevaOrganization

The stakeholder wheel above resolves into **two first-class account types**:

- **SevaSaathi** — every individual member. A SevaSaathi holds **one or more
  personas** (with one **default**) drawn from a **config-driven catalog**:
  `SevaPremi` (the default every member starts with), `Leader`, `Expert`,
  `Influencer`, `Innovator`, `Donor`, `Connector`. Personas drive the CTAs a
  member sees; they are editable in `persona_definitions` without a code
  deploy. Orthogonally, a member carries a **level** — Trainee → Saathi →
  Senior Saathi → Mentor — which is **manually granted** by editorial and
  signals seasoning, not capability.
- **SevaOrganization** — any org account (stored as a `stakeholders` row with
  `is_account = true`). Its **organization persona** is one of `NGO`, `Club`,
  `Academia`, `Government`, `Funding Agency` (also config-driven). An
  organization owns **branches** (title + location) and **invites its own team
  members** into roles (owner / admin / member).

Both types associate with **multiple locations**: a SevaSaathi saves places
with self-chosen titles (Home / Work / Native / Vacation …) and lat-long; a
SevaOrganization records branches. Members grow the network through a
**single-level affiliate link** — when an invited person joins, the inviter
earns configurable points (default 10; see
[foundations/identity-roles.md](foundations/identity-roles.md)).

The full list of operator-tunable values (persona catalog, level ladder,
invite points) lives in **[foundations/identity-roles.md](foundations/identity-roles.md)**.

---

## 5. The Saathi Network — Hyperlocal Operators

SevaPremi is national in reach but **hyperlocal in operation**. Each
locality — pincode, ward, taluka, district, or state level — has one or
more SevaPremi-appointed **Saathis**.

- A Saathi owns the locality's health on SevaPremi: problem quality,
  Change Leader activation, Mission throughput, grievance response.
- Saathis are backed by an **AI copilot** that drafts weekly plans,
  identifies stale problems, and suggests matches — so a single Saathi
  can effectively run a large ward.
- Saathis are paid / incentivised; their remit, KPIs, and code of conduct
  are public.

**Why this matters:** Civic tech fails when it's a website with no humans
behind it. Saathis are the difference between a directory and a movement.

---

## 6. Locality Model — Flexible and Indian

SevaPremi's geography is a **hierarchical tree** that mirrors how India is
actually governed and experienced:

```
India ─┬─ State ─┬─ District ─┬─ Taluka ─┬─ Ward (urban) ─── Pincode
       │         │            │          └─ Village (rural)
       │         │            │
       │         └─ City (overlay, crosses taluka/ward lines)
```

A Mission or a user interest can attach to **any node** in this tree. A
problem can be scoped to "Pincode 560034" or to "all of Tamil Nadu" or to
"Patdi Block, Surendranagar". Public data (census, schemes, boundaries)
is joined at the right node automatically.

### Pilot localities (Phase 3)

Deliberately diverse, to prove the model across very different Indias:

- **Spiritual / intentional communities**: Auroville, Tiruvannamalai,
  Dharamshala, Bir — strong NRI/diaspora pull, great for proving
  remote-participation flows.
- **Northeast**: Guwahati, plus selected districts in Meghalaya and
  Nagaland — tests multilingual + low-bandwidth rigorously.
- **Rural block**: Patdi Block, Surendranagar (Gujarat) — tests
  rural + voice-first UX.
- **Metros**: selected wards in Bangalore, Pune, Mumbai — dense housing
  societies and RWAs, fastest feedback loops.
- **Tier-2**: one of Indore / Jaipur / Coimbatore — underserved by civic
  tech; a strong signal if it works here, it works anywhere.

---

## 7. Problems — Structured, Searchable, Solvable

- **3-level category tree** (e.g., Environment → Waste → Plastic) with
  free-form tags on top.
- **Public data enrichment**: every problem auto-links to relevant
  government schemes, census indicators, and SDG targets.
- **Upvote / downvote / follow** by any authenticated user.
- **Public, SEO-indexable page** for every problem at
  `/problems/[state]/[district]/[slug]` — the directory itself is our
  acquisition channel.

---

## 8. Solutions — Domain Experts Scale What Works

A problem that has been solved once in Bangalore should be _two clicks of
work_ to attempt in Pune. That is the role of **Solution Blueprints**.

- Written by vetted **Domain Experts** against a problem category.
- Versioned, reviewed, and rated.
- A Change Leader or Saathi clones a template into a real project plan —
  steps, roles, budget, KPIs — ready to execute.
- Every successful mission can be converted back into a template, closing
  the learning loop.

---

## 9. Trust, Transparency, Compliance — Built In

SevaPremi's defining commitment is that **we are a discovery and
membership platform, not a custodian of other people's money.**

- **Donations flow donor → NGO directly.** SevaPremi never holds donated
  funds. The donate UI always names the legal NGO payee.
- **80G / FCRA / donor KYC** are the NGO's responsibility on their own
  rails — SevaPremi only displays their status as a badge.
- **SevaPremi's own revenue** (memberships, subscriptions, sponsored
  missions, CSR matchmaking fees) flows into SevaPremi's wallet, tracked
  on an immutable ledger.
- **Transparency surfaces** on every mission page: members, milestones,
  donations-referred counter (where the NGO's partner reports it back),
  activity log, outcomes. Social proof is the growth engine.
- **DPDP Act alignment**: consent receipts, data export, erasure — from
  day one, not retrofit.
- **Child safety**: the Kids stakeholder type requires guardian consent
  and is not publicly displayed.
- **Moderation + appeals** process, published and enforced.
- **Governance council** for category taxonomy, Saathi removal, mission
  takedowns — policy published.

---

## 10. AI & Voice — How Claude + Bhashini Change the UX

AI is not a bolt-on; it is the reason a platform this broad can feel
simple.

- **Voice-first onboarding** in Indian languages (Bhashini ASR → Claude →
  structured fields → user confirm). A farmer in Patdi speaks a problem;
  by the next tap it is categorised, linked to schemes, and locality-placed.
- **Problem intake agent**: classification into 3-level category, tag
  suggestion, scheme linking, public-title drafting.
- **Matchmaker agent**: matches users ↔ problems ↔ missions by stated
  interest, locality, and behaviour.
- **Saathi copilot (agentic)**: drafts weekly plans, flags stale problems,
  drafts outreach, all with human-accept gates.
- **Solution-template drafter**: helps experts turn rough notes into
  structured templates.
- **Circle digest agent**: weekly auto-summary for members and funders.
- **Moderation agent**: flags abuse, PII leaks, spam.

**Safety rail:** no AI write ever lands in a public table silently. Every
agentic write goes through an `ai_suggestions` table with a human-accept
step. This is enforced at the database (RLS) level and tested.

---

## 11. Languages & Accessibility

- **Launch**: English + Hindi.
- **Next wave**: Tamil (Auroville/Tiru), Marathi (Pune/Mumbai), Gujarati
  (Patdi), Assamese (Guwahati), plus Telugu, Bengali, Kannada.
- **Content model**: user-generated text stored in sidecar `*_i18n`
  tables with `(entity, locale, field, value)`, tagged as
  `human | machine` so quality is always visible.
- **TTS play button** on every public problem page.
- **Offline / low-bandwidth**: PWA, image-light mode, SMS fallbacks for
  critical notifications.

---

## 12. Product Roadmap — Phases 0 through 7

> Every phase ships interactive features _and_ polished "Coming Soon"
> placeholders for later-phase features — so the site feels complete
> from day one while the depth builds underneath.

| Phase                                        | Weeks       | Ship                                                                                                                                      |
| -------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 0 — Foundation                               | Week 1      | Repo, CI, Supabase, design system, shareable docs (this one)                                                                              |
| **1 — Directory MVP**                        | Weeks 2–5   | **Launch**: problems + localities + stakeholders + solutions + schemes, all SEO-complete. Later routes live as Coming Soon with waitlist. |
| 2 — Accounts + Profiles                      | Weeks 6–7   | Mobile OTP / Google / magic-link auth; multi-profile; follows; personalised feed; referral hooks.                                         |
| 3 — Missions + Action Circles                | Weeks 8–11  | ChangeLeader onboarding; Mission → Circle → Project → Milestones → Tasks; realtime activity.                                              |
| 4 — Membership Wallet + Donation Referrals   | Weeks 12–14 | Razorpay for membership fees to SevaPremi; donation-referral tracking (donor pays NGO directly); public social-proof counters.            |
| 5 — Solution Blueprints + Domain Experts     | Weeks 15–16 | Expert onboarding; authoring; versioning; clone-to-project flow.                                                                          |
| 6 — AI Copilot + Voice + Deeper Multilingual | Weeks 17–20 | Saathi copilot live in pilots; voice intake; 5 more languages.                                                                            |
| 7 — Trust, Compliance, Impact Hardening      | Weeks 21–22 | Moderation depth, DPDP hooks, outcomes framework, SDG rollups.                                                                            |

---

## 13. Technology & Security — Short Version

| Layer                          | Choice                                                                     |
| ------------------------------ | -------------------------------------------------------------------------- |
| Framework                      | Next.js 15 (App Router, React Server Components)                           |
| Language                       | TypeScript end-to-end                                                      |
| DB + Auth + Storage + Realtime | Supabase (Postgres 15, RLS-enforced)                                       |
| ORM                            | Drizzle (SQL-first, RLS-friendly)                                          |
| UI                             | Tailwind + shadcn/ui + Radix                                               |
| i18n                           | next-intl + Bhashini for ASR/TTS/translation                               |
| AI                             | Anthropic Claude (Opus 4.7 + Haiku 4.5) with prompt caching                |
| Payments                       | Razorpay (primary), Cashfree (fallback) — for SevaPremi's own revenue only |
| Search                         | Postgres FTS + `pg_trgm` (MVP) → Typesense (scale)                         |
| Semantic search                | multilingual-E5-base self-hosted (Railway + FastAPI), pgvector in Postgres |
| Jobs                           | Supabase Edge Functions + `pg_cron`; Inngest when workflows require        |
| Email / SMS                    | Resend (email) + MSG91 (India OTP)                                         |
| Observability                  | Sentry + PostHog                                                           |
| Hosting / CDN                  | Vercel + Supabase Cloud + Cloudflare (WAF)                                 |

**Security baseline**: Row-Level Security on every table, PII encrypted at
rest, append-only audit log, rate limiting on auth + write + AI endpoints,
strict CSP, scanned file uploads, dependency hygiene, DPDP hooks.

---

## 14. Business Model — Six Revenue Lines

We act as a **marketplace / discovery layer**, not as a fiduciary. Revenue
is SevaPremi's own, never a cut of donated funds.

1. **Memberships** — tiered for individuals, families, orgs, donors,
   NGOs, Change Leaders. Free-forever for citizen reporting; paid for
   richer features (analytics, AI copilot, sponsored reach).
2. **Institutional SaaS** — dashboards for schools, universities, RWAs,
   housing societies, corporates (CSR teams) to run their programs on
   SevaPremi rails.
3. **Sponsored / Featured Missions** — clearly labelled, discoverability
   boost for the mission.
4. **CSR matchmaking** — curated pipeline for corporates; fee per match
   or retainer.
5. **Insights for government bodies** — aggregated, privacy-safe, useful
   for planning.
6. **Change Leader premium tooling** — advanced AI copilot, templates,
   analytics.

Donations themselves are free to pass through; they pay no commission to
SevaPremi. This is both the right stance and a sharp wedge against
commission-taking donation platforms.

---

## 15. Growth — Virality, SEO, Trust

- **SEO as the first growth channel.** Every problem, locality, and
  solution is a public, indexable page with structured data and
  programmatic cross-links. A search for "waterlogging in Koramangala"
  lands on our Mission page. This compounds for years.
- **Virality loops.** Invite-with-credits, referral attribution,
  social-share cards per mission, leaderboards per locality, impact cards
  that people want to post.
- **Social proof.** Public ledgers, real photos, Change Leader profiles,
  Domain Expert reputations — hard for competitors to replicate.
- **NRI wedge.** Auroville / Tiru / Dharamshala / Bir + active diaspora
  outreach — remote participation as a first-class experience.
- **Saathi-led GTM.** Paid local operators who activate one locality at
  a time with real hands, not ads.

---

## 16. Moats We Will Build

1. **Data graph** — the linked problems × localities × schemes × solutions
   × outcomes dataset. Gets more useful the more it grows.
2. **Saathi network** — paid, trained, retained local operators.
3. **Solution Blueprint library** — authored by vetted experts; hard to
   bootstrap cold.
4. **Brand / trust.** Non-custody of donations is a credibility moat that
   commission-based platforms can't replicate without cannibalising.
5. **AI co-pilots** tuned on our own data — matchmaking and Saathi
   copilot improve with every mission.

---

## 17. Metrics That Matter

- **Activation**: % of new users who follow / vote / join within 7 days.
- **Repeat participation**: users contributing to ≥ 2 missions.
- **Rupees moved per mission** (referred, not held).
- **Outcome rate**: missions that report verified outcomes / total missions.
- **Locality density**: active users per 10k population per locality.
- **Template replication rate**: templates cloned → executed.
- **K-factor** on invites.
- **SEO organic traffic** to `/problems`, `/localities`, `/solutions`.

---

## 18. Team & Org Design (to be filled by founder)

- **Founder / CEO**: Ajay.
- **Roles to hire (Phase 0–2)**: full-stack lead, designer, first Saathi
  manager, content lead (SEO + editorial), community lead.
- **Extended (Phase 3+)**: 5–10 Saathis for pilots, domain-expert
  relations, partnerships/CSR.
- **Advisory**: civic-tech veteran, NGO-compliance counsel, data-privacy
  counsel, Indian-language AI expert.

---

## 19. Risks & Mitigations

| Risk                                                | Mitigation                                                                                                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Fraud / fake missions                               | Saathi verification, NGO-side KYC (outside our scope), reporting queue, content moderation AI with human escalation. |
| Regulatory drift around civic/fundraising platforms | Staying strictly non-custodial for donations; T&Cs + legal opinion early.                                            |
| NGO partner quality                                 | NGO onboarding checklist + public status flags (80G, FCRA, track record). Badges earned, not bought.                 |
| Multilingual quality                                | Human-reviewed strings marked vs. machine; feedback loop per locale.                                                 |
| Low-bandwidth UX                                    | PWA, image-light mode, SMS fallback, voice-first onboarding.                                                         |
| Saathi burnout                                      | AI copilot to reduce load; clear KPIs; rotation and pay.                                                             |
| Burn vs. revenue timing                             | Membership flow live by Phase 4; non-custodial donations keep unit economics simple.                                 |
| Platform governance disputes                        | Published policy, council, appeal process, transparent takedown log.                                                 |

---

## 20. The Ask

- **Capital** to fund Phases 0–4 and the first 15–20 Saathis.
- **Partners**:
  - 3–5 NGOs per pilot locality willing to be first on the platform.
  - Government body or municipal partner in one metro ward.
  - Data partners for clean pincode / ward / census / scheme feeds.
  - Corporate CSR partner for the first sponsored-mission cohort.
- **Hires** — see §18.
- **Advisors** — civic-tech, compliance, Indian-language AI.

---

## 21. Appendix

- [Architecture](architecture.md)
- [Data model](db-v2/tables.md)
- [Roadmap](roadmap.md)
- Glossary — _Change Leader, Saathi, Mission, Action Circle, Solution
  Template, Locality, Donation Referral_ — see Architecture doc.
