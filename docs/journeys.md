# User journeys

> The information architecture contract. Every new route is justified
> against this catalog. Updated whenever a journey is added or a
> persona's CTA set changes.
>
> Version 0.1 · April 2026

---

## Personas (multi-select)

| #   | Persona                   | One-line                                        |
| --- | ------------------------- | ----------------------------------------------- |
| 1   | Concerned Citizen         | sees stuff, reacts, may report                  |
| 2   | Activist / Volunteer      | wants to join an existing effort                |
| 3   | Connector / Mobiliser     | rallies residents and networks                  |
| 4   | Changeleader              | wants to lead a mission                         |
| 5   | Domain Expert             | credentialed; verifies + authors templates      |
| 6   | Stakeholder Rep           | NGO / gov / panchayat / RWA / school / hospital |
| 7   | Donor / Funder / CSR Head | funds verified missions                         |
| 8   | Inspiration Curator       | shares proven external content                  |
| 9   | Researcher / Journalist   | wants data, patterns, stories                   |
| 10  | Beneficiary               | the person being helped                         |

Editorial / Moderator is internal and not in this list.

---

## Journey catalog — by entry point

### A. Discovery (passive → active)

| Code | Journey                                            | Time   |
| ---- | -------------------------------------------------- | ------ |
| A1   | React-only — see → like / verify / share           | 30 sec |
| A2   | Follow a locality / category / mission for updates | 30 sec |
| A3   | Donate (routed to NGO directly, non-custody)       | 2 min  |
| A4   | RSVP to In-Person Event or Webinar                 | 2 min  |

### B. Contribute (no leadership commitment)

| Code | Journey                                                             | Time   |
| ---- | ------------------------------------------------------------------- | ------ |
| B1   | Report a Problem (voice / photo / text; locality auto-detect)       | 10 min |
| B2   | Share an Inspiration (paste external URL + commentary)              | 5 min  |
| B3   | Add an Idea to an existing problem                                  | 2 min  |
| B4   | Author a Solution Blueprint (anyone; AI screen → verifier sign-off) | 30 min |
| B5   | Verify a Problem (community attestation; optional photo)            | 1 min  |
| B6   | Comment on any post                                                 | 30 sec |
| B7   | Endorse — `validate` (Expert, requires authority badge)             | 5 min  |
| B8   | Endorse — `verify_local` (resident, photo + geo)                    | 5 min  |
| B9   | Endorse — `amplify` (Influencer / Media badge required)             | 30 sec |
| B10  | Endorse — `fund_committed` (Donor pledge)                           | 5 min  |

### C. Leadership (high commitment)

| Code | Journey                                                 | Time                   |
| ---- | ------------------------------------------------------- | ---------------------- |
| C1   | Form a Action Circle from a verified Solution Blueprint | 20 min                 |
| C2   | Cross-locality replication ("Bir worked → try in Tiru") | 20 min                 |
| C3   | Lead a Subproject within an existing Action Circle      | ongoing                |
| C4   | Co-lead (accept invite as 2nd or 3rd Changeleader)      | 5 min accept + ongoing |
| C5   | Capture a Success / Failure / Interim Story             | 30 min                 |

### D. Stakeholder

| Code | Journey                                                 | Time   |
| ---- | ------------------------------------------------------- | ------ |
| D1   | Respond to an invite (inbox-driven; highest conversion) | 5 min  |
| D2   | Browse open invites in your domain                      | 5 min  |
| D3   | Claim a stakeholder profile (transfer org control)      | 15 min |

### E. Expert

| Code | Journey                                                                    | Time                       |
| ---- | -------------------------------------------------------------------------- | -------------------------- |
| E1   | Submit credentials → editorial verifies → become a verifier                | 30 min + verification time |
| E2   | Work the verifier queue (Solution Blueprints, Inspirations)                | ongoing                    |
| E3   | Author with weight — Solution Blueprints from verified experts get a badge | 30 min                     |

### F. Funder / CSR

| Code | Journey                                                       | Time         |
| ---- | ------------------------------------------------------------- | ------------ |
| F1   | Filter missions by category + locality + impact metric → fund | 10 min       |
| F2   | Set CSR criteria → receive matched missions weekly            | 10 min setup |
| F3   | View funded missions' impact dashboard                        | 5 min        |

### G. Reflection / Learning

| Code | Journey                           | Time   |
| ---- | --------------------------------- | ------ |
| G1   | Read Success / Failure Stories    | 10 min |
| G2   | Browse Retrospectives by category | 10 min |
| G3   | Browse the Glossary / Help        | 5 min  |

### H. Replication (the flywheel)

| Code | Journey                                                                   | Time   |
| ---- | ------------------------------------------------------------------------- | ------ |
| H1   | "What worked in similar localities?" — locality-similarity recommendation | 5 min  |
| H2   | Adopt a template directly from a Success Story                            | 20 min |

### I. Help / Onboarding / Feedback

| Code | Journey                                        | Time   |
| ---- | ---------------------------------------------- | ------ |
| I1   | First-time persona-picker + 60-sec tour        | 1 min  |
| I2   | In-app contextual help — `<HelpAnchor>` drawer | 30 sec |
| I3   | Search the /help docs                          | 2 min  |
| I4   | Submit a feature request + vote on others      | 5 min  |

---

## Engagement ladder

| Time budget | Journeys                            |
| ----------- | ----------------------------------- |
| 30 sec      | A1, A2, B5, B6, B9                  |
| 2 min       | A3, A4, B3, D1                      |
| 5 min       | B2, B7, B8, B10, C4, D2, F3, H1, I4 |
| 10 min      | B1, F1, F2, G1, G2                  |
| 20 min      | C1, C2, H2                          |
| 30 min      | B4, C5, E1, E3                      |
| Ongoing     | C3, E2, F2                          |

Most users live in the 30-sec / 2-min tiers. Most _value_ comes from
the multi-week tier (C1–C4). The platform's job: graduate users from
low to high commitment one rung at a time, surfacing the next-rung
CTA via the CTA Engine.

---

## Journeys that do not start with a Problem

This is the IA-defining list. The legacy "post → problem → solution"
mental model misses all of these:

1. **Inspiration-first** (B2)
2. **Solution Blueprint-first** (B4)
3. **Mission-from-Template** (C1)
4. **Cross-locality replication** (C2)
5. **Subproject-lead** (C3)
6. **Co-lead invite** (C4)
7. **Stakeholder-invite-response** (D1)
8. **Open-invite browse** (D2)
9. **Verifier work** (E2)
10. **Funder-filter** (F1)
11. **CSR-criteria** (F2)

Plus reflection paths (G1, G2) which often spawn a new mission later.

---

## Persona × home-page contract

Every signed-in home renders persona-shaped sections. Sections are
empty (or hidden) for personas they don't apply to.

| Persona                 | Home top section                                                            |
| ----------------------- | --------------------------------------------------------------------------- |
| Citizen                 | locality feed (problems near you) + CTAs: report, verify                    |
| Activist / Volunteer    | open Action Circles in your locality + "missions seeking contributors"      |
| Connector               | active circles seeking outreach + "rally residents for X" CTAs              |
| Changeleader            | verified Solution Blueprints + "form a circle" CTA + your active missions   |
| Expert                  | verifier queue + your authored templates + invitations to verify            |
| Stakeholder Rep         | inbox of invites + your org's tagged problems + open invites in your domain |
| Funder / CSR            | shortlist of fundable missions + impact dashboard for funded ones           |
| Inspiration Curator     | recent inspirations near your interests + "share an inspiration" CTA        |
| Researcher / Journalist | story corpus + retrospectives + data-export request                         |
| Beneficiary             | "missions helping people like me near me" + RSVP to events                  |

---

## Persona × primary-entity CTA matrix

For each entity type, the CTA Engine returns the persona-appropriate
primary CTA. This table is the contract; the implementation lives in
`apps/web/lib/cta/registry.ts`.

### On a Problem

| Persona            | Primary CTA                                |
| ------------------ | ------------------------------------------ |
| Citizen            | Add detail / Verify / Share                |
| Activist           | Join existing mission                      |
| Connector          | Mobilise residents                         |
| Changeleader       | Form a Action Circle                       |
| Expert             | Validate (endorsement)                     |
| Stakeholder Rep    | Respond on behalf of org                   |
| Donor              | Pledge funding                             |
| Influencer (badge) | Amplify (endorsement)                      |
| Journalist (badge) | Cover story (endorsement)                  |
| Researcher         | Bookmark for analysis                      |
| Beneficiary        | "I'm affected" — adds to beneficiary count |

### On a Action Circle

| Persona         | Primary CTA                  |
| --------------- | ---------------------------- |
| Citizen         | Follow                       |
| Activist        | Join subproject              |
| Connector       | Recruit members              |
| Changeleader    | Co-lead (if invited)         |
| Expert          | Validate methodology         |
| Stakeholder Rep | Pledge institutional support |
| Donor           | Fund a milestone             |
| Researcher      | Subscribe for retrospective  |
| Beneficiary     | "I'd benefit"                |

### On a Solution Blueprint

| Persona      | Primary CTA                                |
| ------------ | ------------------------------------------ |
| Changeleader | Adopt — form a circle                      |
| Expert       | Verify (if in queue) / Suggest improvement |
| Researcher   | View adoption history                      |
| Donor        | "Show me missions using this"              |

### On an Inspiration

| Persona             | Primary CTA                        |
| ------------------- | ---------------------------------- |
| Anyone              | Like / Share                       |
| Inspiration Curator | Share another like this            |
| Changeleader        | Build Solution Blueprint from this |
| Expert              | Verify the inspiration is genuine  |
| Researcher          | Add to corpus                      |

### On an Event

| Persona    | Primary CTA     |
| ---------- | --------------- |
| Anyone     | RSVP            |
| Connector  | Bring residents |
| Donor      | Sponsor         |
| Journalist | Cover           |

---

## When to update this document

- Any new persona added → add row in the persona table + home-section
  contract.
- Any new entity type → add a CTA matrix table.
- Any new journey → add a row under the relevant entry-point group +
  add to engagement ladder.
- Any new authority badge → reflected in the CTA matrix where it
  unlocks an endorsement-class CTA.

This document is normative for the IA. PRs that introduce routes not
mapped here must justify why in the PR body or update the catalog.
