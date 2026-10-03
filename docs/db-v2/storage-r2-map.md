# SevaPremi v2 database — storage & R2-readiness map

> **Status:** DRAFT blueprint — awaiting founder approval. · **Date:** 21 May 2026
>
> Every storage-bearing column → bucket + visibility + key convention.
> This freeze only makes storage **provider-agnostic**; the R2 client +
> object backfill is a **separate** follow-on prompt. Companion to
> [tables](tables.md), [decisions A8](decisions.md).

## The storage triple (the whole point)

No table stores a full Supabase URL. Every stored object is referenced by
three columns:

```
<name>_bucket      text   -- logical bucket id (provider-agnostic)
<name>_key         text   -- object key/path within the bucket
<name>_visibility  text   -- 'public' | 'private' | 'pii'
```

The app constructs URLs at read time via one storage adapter:
`storageUrl({bucket, key, visibility})`. `public` → CDN base URL;
`private`/`pii` → time-boxed signed URL via the provider SDK. Swapping
Supabase Storage → Cloudflare R2 changes the adapter's base URL + signer
and copies objects under the **same keys** — **no schema migration**.

## Buckets (reconciled to CLAUDE.md's five + ai-artifacts)

| Bucket (v2)        | Today                                    | Access                 | Use                                                                                        |
| ------------------ | ---------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------ |
| `public-media`     | `post-media`, `user-uploads`(photos)     | public, CDN            | avatars, org/stakeholder logos, covers, OG images, voice-first audio, public verify photos |
| `user-uploads`     | `user-uploads`                           | public-read, RLS-write | user photos on content/updates/impact                                                      |
| `documents`        | `documents`                              | private, signed URL    | offer letters, certificates, MOUs, action plans                                            |
| `private-evidence` | `post-media-private`, `private-evidence` | private, signed URL    | PII scans, faces, KYC, gov correspondence, voice audio with PII                            |
| `ai-artifacts`     | (new)                                    | private                | drafts pre-approval, transcripts, embedding source artifacts                               |

> Migration note: today's `post-media`→`public-media`,
> `post-media-private`→`private-evidence`. Object keys carry over; the
> backfill (B5 in [migration-map](migration-map.md)) rewrites `*_path`
> string columns into the triple.

Key convention (uniform): content/entity media =
`{entity_type}/{entity_id}/{ulid}.{ext}`; owner-scoped private/PII =
`{domain}/{uid}/{ulid}.{ext}` (e.g. today's `saathi/<uid>/…` prefix).

## Every storage-bearing column

| Table.column                                            | Bucket                           | Visibility | Key prefix                      |
| ------------------------------------------------------- | -------------------------------- | ---------- | ------------------------------- |
| `profiles.avatar`                                       | public-media                     | public     | `avatar/{uid}/`                 |
| `organizations.logo`                                    | public-media                     | public     | `org/{org_id}/`                 |
| `stakeholders.logo`                                     | public-media                     | public     | `stakeholder/{id}/`             |
| `content.static_og`                                     | public-media                     | public     | `og/{content_id}/`              |
| `media.file`                                            | public-media \| private-evidence | per parent | `{entity_type}/{entity_id}/`    |
| `media.captions`                                        | public-media                     | public     | `{entity_type}/{entity_id}/cc/` |
| `endorsements.evidence`                                 | user-uploads \| private-evidence | public/pii | `endorsement/{id}/`             |
| `authority_credentials.evidence`                        | private-evidence                 | pii        | `credential/{uid}/`             |
| `support_ticket_messages.attachment`                    | private-evidence                 | pii        | `support/{ticket_id}/`          |
| `action_circles.cover`                                  | public-media                     | public     | `circle/{id}/`                  |
| `local_circles.cover`                                   | public-media                     | public     | `localcircle/{id}/`             |
| `events.cover`                                          | public-media                     | public     | `event/{id}/`                   |
| `saathi_applications.aadhaar_card_image`                | private-evidence                 | pii        | `saathi/{uid}/`                 |
| `saathi_applications.photo`                             | user-uploads                     | public     | `saathi/{uid}/`                 |
| `saathi_applications.offer_letter`                      | documents                        | private    | `saathi/{uid}/`                 |
| `saathi_applications.completion_certificate`            | documents                        | private    | `saathi/{uid}/`                 |
| `certificates.pdf`                                      | documents                        | private    | `cert/{kind}/{id}/`             |
| `consent_receipts.evidence`                             | private-evidence                 | pii        | `consent/{uid}/`                |
| `reformed_actor_re_entries.harm_statement`              | private-evidence                 | pii        | `reentry/{uid}/`                |
| `outcome_verifications.evidence_keys[]`                 | user-uploads \| private-evidence | public/pii | `outcome/{circle_id}/`          |
| `kendra_activation_criteria.evidence`                   | documents                        | private    | `kendra/{kendra_id}/`           |
| `government_collaboration_log.mou`                      | documents                        | private    | `gov/{id}/`                     |
| `government_collaboration_log.public_disclosure`        | public-media                     | public     | `gov/{id}/`                     |
| `SwaVikas_modules.audio`                                | public-media                     | public     | `SwaVikas/{track_id}/`          |
| `webinars.recording`                                    | documents                        | private    | `webinar/{id}/`                 |
| `webinars.captions`                                     | public-media                     | public     | `webinar/{id}/cc/`              |
| `sevashop_listings` images (via `media`)                | public-media                     | public     | `listing/{id}/`                 |
| `content_providers.agreement`                           | documents                        | private    | `provider/{id}/`                |
| `claims.evidence`                                       | private-evidence                 | pii        | `claim/{id}/`                   |
| `yatras.cover`                                          | public-media                     | public     | `yatra/{id}/`                   |
| `awards.peer_review_summary`                            | documents                        | private    | `award/{id}/`                   |
| `awards.public_ledger`                                  | public-media                     | public     | `award/{id}/`                   |
| `micro_grants` receipts (via `media`)                   | documents                        | private    | `grant/{id}/`                   |
| `utterances.audio`                                      | private-evidence                 | pii        | `voice/{conversation_id}/`      |
| `compass_corpus_items` source scans (via `media`)       | ai-artifacts                     | private    | `compass/{id}/`                 |
| AI drafts / transcripts (`ai_suggestions.payload` refs) | ai-artifacts                     | private    | `ai/{suggestion_id}/`           |

> Columns that look like storage but are **not**: `inspiration_details.source_url`,
> `compass_corpus_items.primary_source_url`, `events.online_url`,
> `webinars` external links — these are external URLs, not stored objects.
> `sevashop_orders.shipping_address_encrypted` is a **pgsodium column**, not
> storage. `*_sha256` columns are tamper hashes of `documents` objects.

## PII × storage interaction (hard rule 10)

`visibility='pii'` objects (`private-evidence` bucket) are:

- never served from a public CDN; always a short-TTL signed URL;
- gated by the same RLS as their owning row (owner + scoped editorial);
- excluded from logs/exports (the redaction lint covers the _columns_; the
  objects are simply never URL-logged);
- the canonical PII buckets: `private-evidence` (faces/KYC/scans/voice) and
  `documents` (legal PDFs). `aadhaar/pan/bank` _values_ are pgsodium
  columns, not objects.

## R2 cutover (separate prompt — scope recorded here only)

When the R2 cutover prompt runs, **none of this schema changes**:

1. Stand up R2 buckets mirroring the five logical bucket ids.
2. Object backfill: copy every object from Supabase Storage to R2 under the
   **identical key**; verify checksums.
3. Implement the R2 branch of `storageUrl()` (public base = R2 custom
   domain; private/pii = R2 presigned URLs).
4. Flip `STORAGE_PROVIDER=r2` (env). Optionally dual-read during transition.
5. Decommission Supabase Storage buckets after a verification window.

Because every reference is `(bucket, key, visibility)` and the keys are
preserved, the cutover touches **zero rows** and needs **zero migration** —
satisfying the freeze. The only DB-adjacent work is the storage RLS
policies on the R2 side (mirrors of today's bucket policies), which are not
table migrations.
