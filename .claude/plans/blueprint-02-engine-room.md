# Blueprint Chapter 02 — Engine Room

> Schema deltas, AI surfaces, Wisdom Compass tech, cost envelope, moderation pyramid, starter corpus.
> 2026-04-27 · v2.1 · cap 2,000 words · actual ~2,000

---

## 1. Schema deltas, ranked by phase

Every new table ships with RLS + negative tests in the same PR (hard
rule 1). All policies follow the existing `ai_suggestions`/`audit_log`
pattern.

### P1.9 — wedge tables (3 new)

| Table              | Purpose                                                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `founding_elders`  | `(id, name, role_text, joined_at, term_ends_at, public_bio_url, voting_weight, charter_signed_at, deceased)` — Council membership                                                        |
| `vastra_slogans`   | `(id, slug, source_text, locale_default, locale_translations_jsonb, attribution, primary_source_citation, contributor_id, royalty_share_pct, editorial_review_status, gate_decision_at)` |
| `vastra_skus`      | `(id, slogan_id, tier, price_paise, locale_scripts[], royalty_split_jsonb, status, sku_code, design_url)`                                                                                |
| `vastra_orders`    | `(id, user_id, sku_id, qty, total_paise, razorpay_order_id, status, shipping_address_encrypted, placed_at)` — PII-encrypted (pgsodium)                                                   |
| `charter_versions` | `(id, version, body_md, published_at, amendment_proposal_id, ratified_by_elders_at, ratified_by_youth_cohort_at, public_consultation_started_at, public_consultation_ended_at)`          |

Already-existing from P1.8: `ai_suggestions`, `ai_batch_jobs`,
`ai_interactions`, `audit_log`. Locality Pulse promotes from P1.8.

### P2 — community + corpus tables

`local_leaders_forum_members`, `youth_cohort_members`,
`crisis_events`, `compass_corpus_items`, `compass_outputs`,
`compass_audits`, `marketplace_listings`,
`reformed_actor_re_entries`, `slow_news_exceptions`,
`beneficiary_validators`.

### P3 — Mission Action Circles

`mission_action_circles` (extends `mission_circles`),
`pp_n_c_stakeholder_participation`,
`government_participation_caps_log`, `seva_hours_ledger`,
`subproject_taxonomy_extensions` (only if pending-decisions trigger fires),
`outcome_verifications` (Outcome Verifier, Ch 04).

### P4 — Awards + Stories + Verifier-at-scale

`awards`, `awards_nominations`, `awards_peer_reviews`,
`micro_grants`, `success_stories`, `failure_stories`,
`interim_stories`, `retrospectives`, `compass_user_facing_outputs`
(gates internal-only Compass to public surface — see §3),
`generations_audit_findings`, `no_ai_cadence_log`.

### P5+ — pattern surfacing

`ai_pattern_findings`, `replication_predictions`,
`compass_blind_spot_findings`, `cross_locality_similarity_index`.

### Never

`comments_threading_deep` (locked at 1-level reply per
`pending-decisions.md`), `negative_reactions` (no `dislike` /
`disgust` per CLAUDE.md), `public_leaderboards` (anti-list, Ch 10),
`paid_priority_boost` (anti-list).

## 2. AI surfaces — `packages/ai` routing matrix

Every surface listed below writes to `ai_suggestions` (kind enum
extended per surface) and is human-accept-gated. **No agent role
has INSERT/UPDATE on domain tables.** Models picked for cost +
quality fit; review quarterly.

| Surface                           | Model            | Phase                      | Volume / day   | `ai_suggestions.kind`       |
| --------------------------------- | ---------------- | -------------------------- | -------------- | --------------------------- |
| Locality Pulse (P1.8 live)        | Haiku 4.5        | P1.9                       | 33 calls       | `inferred_problem`          |
| Charter classifier                | Haiku 4.5        | P1.9                       | 1× per write   | `charter_violation_flag`    |
| Distress classifier               | Haiku 4.5        | P1.9                       | 1× per write   | `distress_signal`           |
| Vastra slogan curator             | Opus 4.7         | P1.9                       | low            | `slogan_proposal`           |
| Webinar topic miner               | Sonnet 4.6       | P2                         | 1× per week    | `webinar_topic_proposal`    |
| Social drafter                    | Haiku 4.5        | P2                         | 50–100         | `social_post_draft`         |
| Digest composer (Locality Digest) | Sonnet 4.6       | P2                         | 11× per week   | `digest_draft`              |
| SevaThon matcher                  | Haiku 4.5        | P2                         | event-bursty   | `sevathon_match_proposal`   |
| Voice / IVR translator            | Haiku + Bhashini | P2                         | request-driven | `voice_intake_draft`        |
| Awards nominator                  | Sonnet 4.6       | P2.5                       | low (event)    | `award_nomination_proposal` |
| Story-video script generator      | Opus 4.7         | P4                         | low            | `story_script_draft`        |
| Board-game scenario seeder        | Sonnet 4.6       | P4                         | low            | `boardgame_scenario_draft`  |
| Training-content generator        | Sonnet 4.6       | P4                         | low            | `training_module_draft`     |
| Wisdom Compass query              | Opus 4.7         | P1.9 internal / P4+ public | low            | `compass_tension_draft`     |
| AI pattern surfacer               | Opus 4.7         | P5                         | scheduled      | `ai_pattern_finding`        |

**Routing rule (`packages/ai/src/router.ts`):** every call enters
through `routeRequest(surface, payload)`, which (a) loads the
cacheable system prompt, (b) selects model + temperature, (c)
attaches the relevant Wisdom-Compass corpus subset if needed, (d)
streams output to `ai_suggestions`, (e) appends a row to
`ai_interactions` for cost + audit.

## 3. Wisdom Compass — technical architecture

The Compass is a **device, not an oracle** (Ch 01 §8). Engine-Room
implementation:

```
┌────────────────────────────────────────────────────────────────┐
│ packages/ai/src/compass/                                        │
│ ├─ corpus.ts        — typed corpus loader                       │
│ ├─ citations.ts     — primary-source URL verifier (uses WebSearch)│
│ ├─ tension.ts       — multi-voice disagreement surfacing        │
│ ├─ guardrails.ts    — no-personification, no-living-figure-quote │
│ ├─ audit.ts         — quarterly academic-audit harness          │
│ └─ regional.ts      — surface region-appropriate voices         │
└────────────────────────────────────────────────────────────────┘
```

**Corpus storage.** `compass_corpus_items` (P2 table) holds:
`id, kind, title, author, work_title, primary_source_url,
era, region, regional_voice_tags[], citation_method, audited_at,
audit_status`.

**Citation verification pipeline.** When a curator adds an item,
the pipeline calls WebSearch + WebFetch on the supplied
`primary_source_url`, extracts the cited passage, and stores a hash.
Quarterly audit re-runs hash check; failures trigger
`compass_audits.failure_kind = 'citation_drift'`.

**Multi-voice disagreement.** When a Compass query returns 2+
relevant items, the response surfaces the top 2–3 in their own
language with explicit disagreement framing: _"Tagore in [letter,
1921] writes X; Ambedkar in [Annihilation of Caste, 1936 §IV]
writes Y; the tension is Z."_ Personification (`"Gandhi would do
X"`) is blocked at `guardrails.ts` — output is rejected and logged.

**Attribution UI** (P4+ user-facing; internal at P1.9–P3).
Component `<CompassTension>` in `packages/ui` shows each cited
passage in a card with author + work + section + URL. Editorial
override on the same component drops a passage from public view.

**Audit log.** Every Compass output writes to `compass_outputs`;
quarterly external academic audit reads a random 5% sample and
writes findings to `compass_audits`. Three failures in a quarter
triggers a roster review.

## 4. Wisdom Compass starter library — 30 + 30 + 30

> Curated for diversity + primary-source availability. Mark `[v]`
> = verified primary URL, `[e]` = editorial-to-verify before
> publish. Not all 90 ship at P2; the table is the backlog.

### Universal Laws (30)

Thermodynamics (Carnot/Kelvin) `[v]`; Ostrom's 8 commons design
principles (_Governing the Commons_, 1990) `[v]`; reciprocity norm
(Gouldner 1960) `[e]`; subsidiarity (Catholic social teaching +
EU treaty) `[v]`; Goodhart's law (1975) `[v]`; Chesterton's fence
(_The Thing_, 1929) `[v]`; antifragility (Taleb 2012) — used as
_pattern_ not authority `[v]`; slow-vs-fast variables (Holling 1973) `[e]`; sunk-cost fallacy (Arkes/Blumer 1985) `[e]`; Pareto
principle (Pareto 1896) `[v]`; path dependence (David 1985) `[e]`;
tragedy of the commons (Hardin 1968) — paired with Ostrom critique
`[v]`; cobra effect (anecdote) `[e]`; Streisand effect (2003) `[e]`;
Dunbar's number (Dunbar 1992) `[v]`; Cynefin (Snowden 2007) `[e]`;
Pareto improvement (welfare econ classic) `[e]`; loss aversion
(Kahneman/Tversky 1979) `[v]`; Conway's law (Conway 1968) `[v]`;
Gall's law (_Systemantics_ 1975) `[e]`; Schelling points (_Strategy
of Conflict_ 1960) `[v]`; Coase theorem (1960) `[v]`; information
asymmetry (Akerlof 1970) `[v]`; Metcalfe's law `[e]`; ahimsa
(Patanjali Yoga Sutras II.30) `[e]`; ubuntu (African philosophical
literature) `[e]`; golden rule (cross-cultural canon) `[e]`;
ecological carrying capacity `[e]`; tragedy of the anti-commons
(Heller 1998) `[e]`; Lindy effect `[e]`.

### Indigenous Wisdom (30)

Gram sabha (constitutional 73rd amendment 1992; older custom);
sacred groves (devarakadu / kavu / sarna; Ramachandra Guha
_Environmentalism: A Global History_ `[v]`); johads (Tarun Bharat
Sangh, Rajendra Singh chronicled by P. Sainath `[v]`); jajmani
system (William Wiser 1936); langar (Sikh institution); Sangam
literary academy; kalari ethics; Naga / Mizo dorbar village
democracy `[e]`; joint-family mediation (anthropological literature
`[e]`); monsoon-aligned cropping (CGIAR / ICAR ground papers `[e]`);
Bhakti egalitarianism (Bahina Bai, Tukaram, Mira primary verses
`[e]`); Sufi pluralism (Bulleh Shah, Amir Khusrau `[e]`); Amul /
Anand cooperative model (Kurien primary writings `[v]`); khap
panchayats — _with documented harms; surface as "useful for
adjudication, harmful for caste enforcement"_ `[v]`; Apatani
agriculture (Arunachal terraced rice + fish — _Cultural Survival
Quarterly_ `[e]`); Bishnoi tree protection (Khejarli incident 1730
`[v]`); bawdi / baoli stepwell architecture; Eri tank cascades
(Tamil Nadu) `[e]`; Toda buffalo dairying `[e]`; Mendha-Lekha
self-rule `[v]`; Phad water-sharing `[e]`; Adivasi forest
stewardship; Bhoodan land-gift movement (Vinoba primary writings
`[v]`); Chipko movement (Sundarlal Bahuguna, Gaura Devi primary
chronicles `[v]`); Tana Bhagat satyagraha `[e]`; cooperative milk-
distribution (Anand pattern); seed-saving traditions (Navdanya
documentation `[e]`); women's self-help groups (SEWA primary
chronicles, Ela Bhatt `[v]`); Tirukkural ethics; Kabir doha
pluralism `[v]`.

### Historical Figures — Year 1 deceased roster (30)

Indian: Mohandas Gandhi (_Hind Swaraj_ 1909, _Young India_) `[v]`;
B.R. Ambedkar (_Annihilation of Caste_ 1936, Constituent Assembly
debates) `[v]`; Rabindranath Tagore (_Gitanjali_, _Sadhana_) `[v]`;
A.P.J. Abdul Kalam (_Wings of Fire_ 1999) `[v]`; Swami Vivekananda
(Chicago address 1893) `[v]`; **A. Nagraj** (_Madhyasth Darshan_
corpus, Jeevan Vidya Prakashan, Amarkantak — see Sources) `[v]`;
Maulana Azad (_India Wins Freedom_ 1959) `[v]`; Khan Abdul Ghaffar
Khan (Khudai Khidmatgar archives) `[e]`; Savitribai Phule (_Kavya
Phule_ + letters) `[v]`; Jyotirao Phule (_Gulamgiri_ 1873) `[v]`;
Periyar (speeches archive, _Kudi Arasu_) `[e]`; Subhas Chandra Bose
(_The Indian Struggle_) `[v]`; Bhagat Singh (_Why I am an Atheist_ 1930) `[v]`; Tiruvalluvar (_Tirukkural_) `[v]`; Kabir (_Bijak_)
`[v]`; Guru Nanak (Guru Granth Sahib — historical-philosophical
text) `[v]`; Mother Teresa (_Come Be My Light_ 2007) `[v]`; Vinoba
Bhave (_Talks on the Gita_, Bhoodan papers) `[v]`; Jayaprakash
Narayan (_Total Revolution_ 1978) `[v]`; Sundarlal Bahuguna (Chipko
chronicles) `[v]`; M.S. Swaminathan (Green Revolution papers,
M.S. Swaminathan Research Foundation archives) `[v]`; Ela Bhatt
(_We Are Poor But So Many_ 2006) `[v]`; Verghese Kurien (_I Too Had
a Dream_ 2005) `[v]`; Rani Gaidinliu (Naga independence chronicles)
`[e]`; Birsa Munda (Adivasi liberation oral + colonial archives —
mark _contested provenance_) `[e]`; Sarojini Naidu (_The Golden
Threshold_ 1905) `[v]`. Global: Elinor Ostrom (_Governing the
Commons_ 1990) `[v]`; Wangari Maathai (_Unbowed_ 2006) `[v]`; Paulo
Freire (_Pedagogy of the Oppressed_ 1968) `[v]`; Ivan Illich
(_Tools for Conviviality_ 1973) `[v]`.

Living thinkers (Amartya Sen, Vandana Shiva, Aruna Roy, Bunker Roy,
Yogendra Yadav) — **deferred to post-Year-1 review with explicit
written consent** per Ch 01 Wisdom Compass charter §1.

## 5. Cost envelope + automatic degradation

**Monthly cost ceiling: $500/month** for all AI surfaces combined,
across both Foundation and Pvt Ltd usage. (Reasoning: ~$5/mo
Locality Pulse + ~$50/mo Charter+distress classifier at modest
volume + ~$200/mo Compass + Vastra curator + ~$245/mo runway.)

**Daily caps** (configured in `packages/ai/src/limits.ts`,
overridable from `ai_cost_limits` table for editorial override):

| Surface             | Daily cap |
| ------------------- | --------- |
| Locality Pulse      | $1        |
| Charter classifier  | $5        |
| Distress classifier | $5        |
| Wisdom Compass      | $10       |
| All others combined | $5        |
| Cumulative monthly  | $500      |

**Alerting** (PostHog event + email): 50% / 75% / 90% of monthly.

**Automatic degradation** (in order):

1. At 90% monthly: Opus → Sonnet for non-safety surfaces.
2. At 95%: Sonnet → Haiku for non-safety surfaces.
3. At 100%: non-safety surfaces suspend; Charter classifier and
   Distress classifier (safety-critical) continue at half-rate.
4. At 110%: full halt of non-safety; safety surfaces continue;
   editorial paged.

Cost data lives in `ai_interactions.cost_usd` already; aggregate via
materialised view `ai_cost_daily` refreshed hourly.

## 6. Moderation pyramid

```
        ┌──────────────────────┐
        │ Founding Elders veto │  ← Charter-level only
        ├──────────────────────┤
        │ Editorial review     │  ← takedowns, locks
        ├──────────────────────┤
        │ Trained responders   │  ← distress queue (Ch 04)
        ├──────────────────────┤
        │ AI suggestion        │  ← classifier outputs
        └──────────────────────┘
```

AI never decides; it queues. Trained responders act on distress
signals (with mandatory-reporter handoff when child safety, helpline
escalation otherwise — Ch 04). Editorial handles takedowns and
locks. Founding Elders intervene only on Charter-level disputes.

## 7. Three example UI surfaces — tonal palette

### Problem detail (`/[locale]/problems/[slug]`)

Warm second-person locality framing: _"Saathi-attested in
Patdi Block, 14 hours ago."_ Persona-aware primary CTA. Endorsement
weights surfaced inline with badges. `<HelpAnchor>` on novel terms
(_Mission Circle_, _verify-local_, _Solution Template_). Image with
`next/image`; tap targets ≥44 px; sticky-bottom action bar on mobile.
**No anger amplification, no perpetrator naming.**

### Awards landing (`/[locale]/awards`) (P2.5+)

Gentle reverence: "The people quietly doing the work." No
leaderboard, no rankings; nominations grouped by category (locality,
domain, beneficiary-impact); each nominee renders a one-paragraph
bio + Outcome-Verifier-attested impact + a citation back to the
Solution Template they used or authored. Empty state coaches:
"Know someone in your locality? Nominate them."

### Crisis page (`/[locale]/crisis/[event-slug]`)

Calm urgency. Helpline numbers (iCall 9152987821 / AASRA 9820466726
/ Childline 1098 / NCW 7827170170) at the top. Verified-need
tagged. No anger, no blame copy. Crisis editor's name and
on-shift status shown. Mobilisation SLA clock visible. Off-ramp
copy ready when the crisis closes.

---

## Decisions for Ajay (Chapter 02)

**D-02-1 · `before-P2`** — Confirm the **$500/month AI cost
ceiling** with the four-step automatic degradation. Alternative:
$300/mo (tighter, but Compass + Vastra slogan curator may starve)
or $1,000/mo (more headroom, less discipline). Default: $500.

**D-02-2 · `before-public-launch`** — Confirm **Wisdom Compass is
internal-only at P1.9–P3** and gates to user-facing surface only
at P4+ after two passing academic audits. Alternative: surface a
read-only excerpt at P2 to start audit-feedback loop earlier.
Default: keep internal until P4+.

---

### 3-line summary

- Schema deltas ranked across P1.9 / P2 / P3 / P4 / P5+ / never; P1.9 ships 5 new tables (Founding Elders, Vastra slogans + SKUs + orders, Charter versions) plus Locality Pulse promoted from P1.8.
- 15 AI surfaces routed through `packages/ai`, all `ai_suggestions`-gated, model-tiered Haiku/Sonnet/Opus by complexity, with a $500/month ceiling and four-step automatic degradation that protects safety-critical Charter and Distress classifiers last.
- Wisdom Compass starter corpus catalogued (30 Universal Laws + 30 Indigenous Wisdom + 30 Historical Figures, deceased-only Year 1) with citation pipeline using WebSearch and a quarterly external academic audit hardwired into `compass_audits`.

---

### Sources

- [Madhyasth Darshan (canonical site)](https://madhyasth-darshan.info/)
- [About A. Nagraj — The Propounder](https://www.thecoexistence.org/our-philosophy/gratitude-a-nagraj-the-propounder-of-worldview-of-harmonious-coexistence/)
- [Madhyasth Darshan — About A. Nagraj](https://www.madhyasth.org/introduction/about-propounder-a-nagraj)
