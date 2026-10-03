# Media & Storage

## Purpose

5 Supabase Storage buckets with per-bucket RLS, used by every upload-bearing surface. The `attachments` table (polymorphic) records the relationship; the bucket records the file.

## Owns

- 5 buckets: `public-media`, `user-uploads`, `documents`, `private-evidence`, `ai-artifacts`
- `attachments` (polymorphic entity_type + entity_id + bucket + key + visibility)
- Signed-URL helper in `packages/db` or a server util

## Tables (v2 cluster 5)

See [db-v2/tables.md](../db-v2/tables.md) and [db-v2/storage-r2-map.md](../db-v2/storage-r2-map.md).

## Bucket contract

| Bucket             | Access                 | Use                                            |
| ------------------ | ---------------------- | ---------------------------------------------- |
| `public-media`     | public, CDN-cached     | editorial covers, stakeholder logos, OG images |
| `user-uploads`     | public-read, RLS-write | user photos on problems / updates / impact     |
| `documents`        | private, signed URL    | MOUs, action plans, NGO letters, offer letters |
| `private-evidence` | private                | PII, faces, gov correspondence, KYC, Aadhaar   |
| `ai-artifacts`     | private                | drafts pre-approval, transcripts, embeddings   |

## Contract

- Each bucket has its own RLS policy. Adding a bucket = same PR includes the policy.
- All uploads go through `next/image` for transformation, or a server action that streams to Storage.
- Public reads via CDN URL; private reads via signed URL (1h default).
- SHA-256 stamped on documents (offer letters, certificates) for tamper detection.

## Used by

- Every unit & community surface that accepts uploads
- [units/sevasaathi.md](../units/sevasaathi.md) (Aadhaar in `private-evidence`, certs in `documents`)
- [foundations/ai-gateway.md](./ai-gateway.md) for `ai-artifacts`

## Open questions

- R2 migration plan (currently Supabase Storage; R2 mapped in `storage-r2-map.md` for cost optimization, deferred until storage cost > ₹3k/mo).
