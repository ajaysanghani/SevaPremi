# Blueprint Chapter 10 — Risks, Anti-MLM, Anti-list, Decisions Consolidated

> Twelve risks. The anti-MLM rule with worked example. Ten things we will not build. The 15 decisions for Ajay.
> 2026-04-27 · v2.1 · cap 2,000 words · actual ~990

---

## 1. Top 12 risks + mitigations

| #   | Risk                                            | Category     | Mitigation                                                                                                             |
| --- | ----------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | FCRA registration delayed / declined            | Regulatory   | FCRA Prior Permission for project-scope Year 2; full registration Year 4; diaspora ramp paced (Ch 03 §5; Ch 09 §6)     |
| 2   | MLM-optics challenge from regulators / press    | Regulatory   | Anti-MLM rule operationalised in Charter §4 + worked example (§2 below)                                                |
| 3   | IT Act intermediary safe-harbour breach         | Regulatory   | SPOC + grievance officer published Day 90; Charter classifier + distress queue + takedown SLA (Ch 02 §6)               |
| 4   | DPDP non-compliance                             | Regulatory   | DPDP Officer Day 15; consent receipts; PII column-level encryption; data-minimisation default (CLAUDE.md hard rule 10) |
| 5   | POCSO violation in youth flow                   | Regulatory   | Parental-consent gate; identity-suppression for under-18; trained-responder protocol (Ch 04 §3)                        |
| 6   | Wisdom Compass mis-attribution / hallucination  | Reputational | Internal-only P1.9–P3; primary-source-only; quarterly external academic audit (Ch 02 §3, Ch 01 §8)                     |
| 7   | Founder dependency / burnout                    | Reputational | Distributed Ownership Day-1; 2030 succession protocol; anti-personality-cult rule (Ch 06 §7–§8)                        |
| 8   | Sectarian / political capture of brand          | Reputational | Charter slow-amendment lock; Founding-Elder veto; election non-acceleration; classifier (Ch 01, Ch 06, Ch 08)          |
| 9   | Government overreach via Mission-Circle funding | Reputational | 20% / 25% caps + Public+Private ≤ 60%; org-level firewall; public ledger 30 days (Ch 08)                               |
| 10  | Saathi burnout / cohort attrition > 30%         | Operational  | Saathi Care pods + 12-month sabbatical right + buddy system + 20% over-recruitment buffer (Ch 04 §7; Ch 09 §6)         |
| 11  | Steward fiefdom / Locality Steward capture      | Operational  | 2-year terms; Saathi-vote ≥66% renewal; Local Leaders Forum review; revocable any time (Ch 03 §2)                      |
| 12  | Patron concentration > 25% from one Patron      | Financial    | Schema concentration check; refuse top-up; 60-day recruit replacement (Ch 07 §4)                                       |

**Bonus risks tracked but not top-12:** AI cost runaway (mitigated
in Ch 02 §5 four-step degradation); Razorpay outage (Cashfree
fallback Ch 09 §6); Supabase quota (offsite backups); Slow-News
exception abuse (monthly review Ch 06 §2); fake-Saathi /
manufactured endorsement (KYC + Local Leaders Forum verification +
graph anomaly detection); Vastra slogan editorial gate failure
(three-stage gate Ch 07 §1.3).

## 2. Anti-MLM published commitment

**The rule, in one sentence.** _No participant on SevaPremi ever
earns financial benefit from the levels below them in any
hierarchy._

**Worked example.** Saathi A goes through Cohort #1 and trains a
strong candidate, Saathi B, who later joins Cohort #2 and runs
their own locality. Over the next 12 months Saathi B leads three
successful Mission Circles, authors a Solution Template that gets
adopted in two other localities, and is promoted to Senior Saathi
with an outcome bonus.

**What Saathi A receives from B's outcomes: nothing.**

A's stipend is for A's own field-time, A's own missions, A's own
Templates, A's own mediation work. B's outcomes credit only B.
A may receive recognition for cohort-mentoring (Quiet Mediator
Award eligibility, Ch 05 §3), but recognition is not financial,
and recognition cannot be denominated in B's outputs.

The rule applies to **all merit ladders** (Saathi → Senior →
Anchor → Regional Anchor → Locality Steward / Solution Steward),
to **all revenue streams** (Vastra royalties, Locality Digest
revenue share, Patron-tier dues, Awards micro-grants, Seva
Hours), and to **all referrals** (no referral bonus, no
recruitment quota, no equity granted for bringing others in).

**Schema-enforced.** Royalty splits in `vastra_skus` and
`solution_template_royalties` reject any row whose recipient list
references a "downstream" user. The Foundation board reviews
this constraint annually for circumvention attempts.

This is published at `/charter/anti-mlm` with the same one-
sentence rule + worked example + schema-enforcement note.

## 3. Anti-list — features we will NOT build

Tied to Charter lines. Floor of ten:

1. **Anonymous posting** — Charter line: real names; reformed-
   actor pathway is the _only_ re-entry route.
2. **Dating / matrimony** — outside problem-resolution scope;
   PII / safety risk.
3. **Predictive lending or credit scoring** — Power-Asymmetry
   weaponisation; data-minimisation violation.
4. **Electoral prediction or voter-targeting** — apolitical lock
   (Charter §4).
5. **Named-perpetrator boards** — blame-free Charter line.
6. **Paid prioritisation of problems / missions / templates** —
   contradicts the Trust Engine; ranks by money not by trust
   (CLAUDE.md non-custody + Ch 07 §2).
7. **Citizen-vs-citizen leaderboards** — non-zero-sum Charter
   line; Awards have no leaderboard either (Ch 05 §3).
8. **Gambling / lottery / chance-based mechanics** — Charter line
   on no-coercion / wholesomeness.
9. **AI-generated speech attributed to living people without
   consent** — Wisdom Compass charter §1 + ethical-AI policy
   (Ch 01 §8, Ch 02 §3).
10. **Comments before P2** — locked in CLAUDE.md; deep threads
    locked never.
11. **Negative reactions / dislike / disgust** — Charter line on
    no anger amplification; concerns route privately to
    `post_flags` (CLAUDE.md).
12. **Government revenue at org level** — Charter §4 line; only
    Mission-Circle level inside P-P-N-C caps (Ch 08).

## 4. Decisions Required from Ajay — consolidated final list (15)

| #      | Tag                    | Decision                                                                                                                                 | Default    | Chapter |
| ------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------- |
| D-00-1 | `decide-now`           | P1.9 wedge = Vastra + Founding Elders + Locality Pulse + Charter + Three Mirrors stub _only_                                             | Yes        | 00      |
| D-00-2 | `before-public-launch` | Sunset successor = new public charitable trust (vs Wikimedia India / Azim Premji etc.)                                                   | New trust  | 00      |
| D-00-3 | `decide-now`           | Anti-personality-cult rule at Charter level                                                                                              | Yes        | 00      |
| D-01-1 | `decide-now`           | Section 8 + Pvt Ltd hybrid (vs Section 8 only / Trust only)                                                                              | Hybrid     | 01      |
| D-01-2 | `before-public-launch` | The SevaPremi Public Trust as Sunset successor; Elder/Ground/Youth seats                                                                 | Yes        | 01      |
| D-01-3 | `decide-now`           | Approve publishable Charter prose at /charter (or specify edits)                                                                         | Approve    | 01      |
| D-02-1 | `before-P2`            | $500/month AI cost ceiling + four-step automatic degradation                                                                             | $500/mo    | 02      |
| D-02-2 | `before-public-launch` | Wisdom Compass internal-only at P1.9–P3, public-surface gated to P4+ post 2 audits                                                       | Yes        | 02      |
| D-03-1 | `decide-now`           | Saathi stipend band ₹15k–₹25k/mo + outcome bonus                                                                                         | ₹15–25k    | 03      |
| D-03-2 | `before-P2`            | Influence Council deferred post-Year-1 review                                                                                            | Defer      | 03      |
| D-04-1 | `before-P2`            | Free-tier-first launch: paid Academy tiers go live per-track only after 1,000 free enrolments                                            | Free-first | 04      |
| D-04-2 | `decide-now`           | Reformed-Actor re-entry threshold = ≥66% scoped community consent + annual review                                                        | 66%        | 04      |
| D-06-1 | `before-P2`            | Slow-News Trending threshold = ≥200 reactions in ≤24h OR ≥3 Saathi flags                                                                 | ≥200 / 24h | 06      |
| D-07-1 | `before-P2`            | Year-1 grants priority list (Rohini Nilekani / Omidyar / Skoll / Co-Impact / EdelGive / ATE Chandra / Bhavishya Bharat) + exclusion list | Approve    | 07      |
| D-09-1 | `decide-now`           | Year-1 founding team sequence + ₹2.0–2.4 Cr Year-1 burn budget                                                                           | Approve    | 09      |

Decisions tagged `decide-now` (8) need to land before the wedge
ships. `before-P2` (5) need to land before P2 schema migrations.
`before-public-launch` (2) need to land before any external
investor / press conversation.

## 5. Derivative phase plan filenames

Each phase below should be detailed in a phase plan under
`.claude/plans/`:

- **`p1.9-wedge-vastra-elders-pulse-charter.md`** — first ship.
  Founding Elders Council seated, `/charter` published, Vastra
  SKUs 1–5 live, Locality Pulse 7-night uptime, Charter classifier
  active, Three-Mirrors UI stub.
- **`p2.0-reactions-inspiration-idea.md`** _(exists)_ — extend with
  Locality Digest free tier + Marketplace + Crisis Mode +
  Reformed-Actor pathway.
- **`p2.5-solution-templates.md`** _(exists)_ — extend with first
  Awards cycle + Vastra line extension to Kurta / Scarf / Dupatta.
- **`p3.0-mission-circles.md`** _(exists)_ — extend to Mission
  Action Circles + P-P-N-C governance + Outcome Verifier role +
  Saathi Care pods + community-radio partnership.
- **`p4.0-stories-summit-no-ai-day.md`** _(new)_ — Stories +
  Retrospectives + Annual Summit + Beneficiary Voice panel +
  No-AI Cadence + Generations Audit.
- **`p5.0-ai-pattern-surfacing.md`** _(new)_ — Compass user-facing
  surface (post 2 audits) + replication-prediction model in
  `ai_suggestions` only + diaspora chapter ramp.

---

### 3-line summary

- Twelve top risks span regulatory (FCRA / MLM optics / intermediary / DPDP / POCSO), reputational (Compass mis-attribution / founder dependency / sectarian capture / government overreach), operational (Saathi burnout / Steward fiefdom), and financial (Patron concentration); each with mitigation cross-referenced into earlier chapters.
- Anti-MLM rule published at /charter/anti-mlm with one-sentence rule + worked example (Saathi A trains Saathi B → A receives nothing for B's outcomes); anti-list of 12 features we will not build, every entry tied to a Charter line.
- 15 decisions consolidated for Ajay across the 11-chapter blueprint, tagged decide-now (8) / before-P2 (5) / before-public-launch (2), with the cap of 15 reached and zero new decisions introduced in this chapter.
