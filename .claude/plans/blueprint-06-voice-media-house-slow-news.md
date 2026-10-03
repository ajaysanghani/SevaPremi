# Blueprint Chapter 06 — Voice

> Media House, Slow News + exceptions, Press, Festival calendar, Founder narrative + 2030 succession.
> 2026-04-27 · v2.1 · cap 2,000 words · actual ~1,580

---

## 1. SevaPremi Media House — production pipeline

A small editorial operation publishing across owned + earned
channels, **always Charter-gated**, mostly slow.

```
Sources                     Drafts                       Publish
─────────                   ──────                       ────────
Locality Pulse        ──┐                              ┌─► /[locale]/stories
Mission updates        │                               │   /[locale]/locality-digest
Saathi field notes     ├─► Editor's queue              ├─► YouTube
Outcome verifications  │   (Charter classifier         ├─► WhatsApp Channels
Beneficiary voices     │    + Slow-News default)       ├─► LinkedIn / Instagram
Wisdom Compass tensions├─► AI-drafted social posts ────┤   X / Koo / ShareChat / Moj
                       │   (ai_suggestions kind:       │   (regional language preferred)
                       │    social_post_draft)         ├─► Community radio (P3+)
                       └─► Story-video script (Opus)   └─► Regional print (P3+)
```

**Pipeline rules:**

- Every draft enters `editorial_inbox` with provenance
  (`locality_pulse_id` / `mission_id` / `outcome_verification_id` /
  `compass_output_id`).
- Charter classifier (Ch 02 AI surface) runs synchronously on every
  draft. Sectarian / political / vulgar / blame-amplifying drafts
  are _blocked from publish queue_, not silently rejected — the
  block is logged for editorial review.
- Beneficiary Voice review for every story that names a
  beneficiary. Consent receipt required and stored.
- Distress classifier runs on every comment, every reply, every
  inbound DM. Positive hits route to trained-responder queue.

**Schema (P3):** `editorial_inbox`, `editorial_drafts`,
`charter_classifier_blocks`, `social_publishes`, `consent_receipts`.

## 2. Slow News — default + two exceptions + monthly review

**Default cadence: ≥2 weeks** between event and publish on any
SevaPremi-owned channel. The discipline is the moat: it forces
verification, beneficiary consent, and Outcome-Verifier corroboration
on anything we say.

### Trending exception (4-hour cooling period)

A story qualifies for expedited path if **either**:

- ≥X reactions in ≤Y hours on the underlying problem (calibrated
  per-locality at P2 launch — start with X=200 / Y=24h; tune
  monthly), **or**
- ≥3 verified local Saathis from the same locality independently
  flag the underlying problem.

Expedited still requires:

- 4-hour cooling period after editorial draft is ready
- Charter classifier pass
- A named editor on shift signs the publish
- Beneficiary consent if any beneficiary is identifiable

### Critical exception (immediate)

For declared `crisis_event` (Ch 05 §4) involving human safety,
public-health emergency, child safety, or environmental disaster.
Publish immediately under crisis-mode protocol:

- Named editor on shift signs every Critical-path publish
- Charter classifier still runs; failure triggers a Founding-Elder
  override request (rare)
- Helpline numbers always visible
- Anti-personality-cult rule still applies — no founder name in
  Critical copy unless the story is _about_ a Charter-amendment
  vote

### Monthly exception-rate review

If exceptions exceed **10% of publications in any month**, the
2-week default is too slow — re-tune. Schema log:
`slow_news_exceptions (id, story_id, exception_kind,
declared_at, justification_md, reviewed_at, review_outcome)`.

## 3. Owned channels — multi-platform automation matrix

| Channel                     | Format priority                               | AI surface                                | Cadence                             |
| --------------------------- | --------------------------------------------- | ----------------------------------------- | ----------------------------------- |
| `/[locale]/stories`         | Long-form text + photo + outcome verification | Story-video script (Opus, P4)             | 2–4 weekly per emergent site (slow) |
| `/[locale]/locality-digest` | Persona × locality digest                     | Digest composer (Sonnet)                  | Weekly per locality                 |
| WhatsApp Channels           | 1–3 sentence + image card                     | Social drafter (Haiku)                    | Daily across active sites           |
| YouTube                     | 1–8 minute video (subtitles, voice-first)     | Story-video script generator (Opus, P4)   | Weekly                              |
| LinkedIn                    | 4–8 paragraph post                            | Social drafter (Haiku) + editorial polish | 2–3 weekly                          |
| Instagram                   | Carousel of 8 panels                          | Social drafter (Haiku)                    | 3–4 weekly                          |
| X (Twitter)                 | Thread of 4–8                                 | Social drafter (Haiku)                    | 2–3 weekly                          |
| Koo                         | Native-language thread                        | Social drafter + Bhashini                 | 1–2 weekly per language             |
| ShareChat / Moj             | Short video / image                           | Social drafter (Haiku)                    | 2–3 weekly per language             |

**All AI-drafted social posts** land in `ai_suggestions.kind =
'social_post_draft'`. Editorial accepts/edits/rejects. **Auto-
publish is forbidden.** Charter classifier runs _before_ the draft
reaches editorial _and_ before publish (double pass).

**Multilingual default:** every social publish goes out in the
locality's primary language _first_, English second (if at all).
Bhashini handles regional-script generation.

## 4. Press strategy — earned media

**Beat reporters per emergent site.** When a site declares
saturation (Ch 03 §8 thresholds met), Editorial assigns a
_beat reporter relationship_ — a named civic journalist at a major
regional outlet who gets first-look access to the site's
retrospectives, outcome verifications, and Mission Circle
outcomes. Reporter signs a one-page understanding (no
party-political framing; no commercial endorsement; outcome
verifications cited).

**Embargo program.** Major outcome verifications and Solution
Template launches go to 3–5 beat reporters under 24-hour embargo.
Builds repeat coverage; protects against superficial spin.

**Data drops.** Quarterly anonymised drops of: locality saturation
metrics (deduped), Mission-Circle outcome distribution, Solution
Template adoption counts, beneficiary survey aggregates. Drops are
under Open Government Data attribution norms (Ch 08): cited URL

- retrieval date + version + license (CC-BY-NC). Researchers /
  Journalists persona (Ch 03) gets streamlined access.

**Press contacts roster:** lives in
`packages/db/src/seed/press-contacts.ts` (private, not committed
plain-text — encrypted secret). Editorial-only access.

## 5. Community radio + regional print (P3+)

**Community radio.** SevaPremi has the right shape for community
radio — voice-first, locality-anchored, Bhashini-friendly. P3
launches:

- A weekly 20-minute slot at 3–5 community radio stations near
  emergent sites (via partnerships with Gurgaon ki Awaaz / Radio
  Bundelkhand / Kumaon Vani / Sangam Radio archetype stations).
- Format: Saathi field-update + Wisdom Compass tension reading +
  beneficiary voice + helpline + RSVP-able event.
- Production: editorial + the local Saathi co-host. No remote
  studio — recorded at Kendra or station.

**Regional print.** Quarterly _Locality Digest_ print edition for
every emergent site that has ≥500 Locality Digest subscribers
(Ch 07). 12–24 page newsprint; cost per copy ~₹15; sold at ₹50
or distributed free at Kendras + SevaThons. Print run paid by
Patrons sponsorship at the _site_ level (not the org level).

## 6. Festival + Indian-calendar marketing

A wholesome national platform respects the Indian calendar
without sectarian capture.

| Window                                     | Mobilisation theme                                 |
| ------------------------------------------ | -------------------------------------------------- |
| Sankranti / Pongal / Lohri / Bihu (Jan)    | Cooperative agriculture; warmth; harvest           |
| Republic Day (Jan 26)                      | Constitutional commitments; Ambedkar texts         |
| Holi (Mar)                                 | Reconciliation; reformed-actor stories             |
| Eid-ul-Fitr (variable)                     | Composite-culture stories; Sufi pluralism          |
| Akshaya Tritiya (Apr-May)                  | Patron Think Tank renewal; Vastra capsule release  |
| World Environment Day (Jun 5)              | Ecological wholeness; tree / water mission stories |
| Independence Day (Aug 15)                  | Charter recital; Founding Elders address           |
| Onam (Aug-Sep)                             | Solidarity stories; cooperative meals              |
| Navratri / Durga Puja / Dussehra (Sep-Oct) | Women-led missions; Sarojini Naidu corpus          |
| Bhai Dooj / Diwali (Nov)                   | Light + slow-down; No-AI Day if quarter aligns     |
| Children's Day (Nov 14)                    | Youth Cohort surfacing; POCSO awareness            |
| Christmas + year-end giving (Dec)          | Donor + diaspora; Mother Teresa corpus             |

**Charter neutrality:** festivals are _cultural anchors_, never
_religious alignments_. SevaPremi communications reference the
window, the wholesomeness, and the corpus voice — not the deity
or doctrine.

## 7. Founder narrative workstream + anti-personality-cult rule

**The work, not the personality** (Charter §4 line, Ch 01 §4).
Operationalised:

- **No founder face on home page, app icon, login, or onboarding.**
  Saathis, Kendras, and Beneficiary Voices fill those surfaces.
- **No founder name in product copy** outside the `/about` page.
- **No "founder's letter" cadence.** Replaced by a _Founding
  Elders + Local Leaders Forum quarterly letter_ — multi-author,
  multi-voice.
- **Founder narrative on owned + earned media** centres the
  _platform pattern_ (P-P-N-C, Bloom-Anywhere, Wisdom Compass) —
  not the founder's biography.
- **Founder bio length** capped on `/about` at 200 words.
- **Speaking engagements** (founder accepts) are framed as
  representing SevaPremi the platform; the platform's pattern is
  the talk; founder's name is not the talk title.

**Anti-personality-cult check.** Editorial runs a quarterly check
on the prior-quarter publish corpus: % of items mentioning
"Ajay" / "Sanghani" / "founder" must stay under 5%. Above 5%
triggers a copy-rebalancing sprint.

## 8. 2030 succession protocol

**Goal:** by 2030, SevaPremi survives Ajay's 90-day absence
without operational degradation. Distributed Ownership (Ch 03)
means Ajay's day-to-day footprint is already light by Year 1.
The succession protocol formalises the handover.

**Year-by-year:**

| Year          | Founder role                                                                 | Deputy role                                     |
| ------------- | ---------------------------------------------------------------------------- | ----------------------------------------------- |
| Year 1 (2026) | Vision + Wisdom Compass curation + external partnerships                     | Deputy criteria _defined_ (no person yet)       |
| Year 2 (2027) | Vision + Compass + external; ops delegate fully to Saathi Ops Lead           | Deputy _selected from platform-merit team_      |
| Year 3 (2028) | Vision; Compass curation hands off in stages                                 | Deputy progressively assumes ops + external     |
| Year 4 (2029) | External + Sunset Trust trustee role; minimal day-to-day                     | Deputy is acting CEO in everything but title    |
| Year 5 (2030) | Handover complete; Ajay continues as Founding Elder seat (no executive role) | New CEO (Deputy promoted) + new Deputy selected |

**Deputy criteria (Charter-binding):**

- ≥2 years on platform with verified contribution audit-trail
- No unresolved authority disputes
- Founding Elders endorsement (≥66% of seated Elders)
- Saathi vote: **≥66% of registered active Saathis** affirm
- Charter alignment scenario test passed

**Selection process:**

- 60-day public consultation
- Three-Mirrors review (Wisdom Compass + Local Leaders Forum +
  Youth Cohort)
- Final ratification by Founding Elders + Saathi vote in parallel;
  both must pass

**Anti-coup-clause:** Founder cannot unilaterally remove a
designated Deputy after Year 2 — only the Founding Elders +
Saathi vote can.

**Schema (P5):** `succession_milestones`, `deputy_designations`,
`saathi_succession_votes`.

---

## Decisions for Ajay (Chapter 06)

**D-06-1 · `before-P2`** — Confirm the **Slow-News exception
threshold (Trending: ≥200 reactions in ≤24 h OR ≥3 Saathis flag)**
as the launch calibration. Alternatives: tighter (≥500/24h, slower
exception use) or looser (≥100/24h, more exceptions). Default:
≥200/24h, monthly review tunes.

---

### 3-line summary

- SevaPremi Media House publishes via a Charter-classifier-gated pipeline across `/stories`, Locality Digest, WhatsApp, YouTube, LinkedIn, Instagram, X, Koo, ShareChat, Moj — multilingual-first, AI-drafted social posts always editorial-accepted, never auto-published.
- Slow News default ≥2 weeks with Trending (4-hour cooling) and Critical (immediate, named editor) exceptions; monthly exception-rate review tunes thresholds; community radio P3+; quarterly print Locality Digest editions for sites with ≥500 subscribers.
- 2030 succession is operational: Year 1 defines deputy criteria, Year 2 selects from platform-merit team, Year 3–4 progressive handover, Year 5 full transfer with founder reverting to Founding Elder seat — gated by Founding-Elders ≥66% + active-Saathi ≥66% concurrent vote, with anti-coup clause protecting designated Deputy.
