-- DB audit 12 Jun 2026 (P0): restore role grants on every relation that lost
-- (or never received) them. Root cause: this project has no ALTER DEFAULT
-- PRIVILEGES, so v2 DROP+CREATE migrations and post-cutover tables shipped
-- with RLS policies but zero grants — anon/authenticated get
-- "42501 permission denied" before RLS is even evaluated. Verified against
-- Test via information_schema + has_table_privilege(): 94 relations affected.
-- Third incident of this class (solution_details, c8 circles); the new CI
-- check (.github/scripts/check-grant-coverage.sh) prevents a fourth.
--
-- Scoping rules (derived from each table's RLS policies via pg_policies,
-- then hand-reviewed):
--   * SELECT to anon+authenticated only where a genuinely public policy arm
--     exists (qual true / auth_can_see / is_public / published).
--   * Owner/editorial-gated tables: authenticated only.
--   * Writes to authenticated where a write policy exists (RLS still gates rows).
--   * anon INSERT only on the 5 tables whose policies explicitly allow
--     NULL-user rows (anonymous forms/tracking).
--   * Service-role-only tables (editorial_inbox, embeddings, webhook_events,
--     rate_limit_*) intentionally get nothing.
-- GRANT is idempotent — safe to apply to either environment.

-- ============================================================
-- Known prod-visible fixes first
-- ============================================================
-- profile_places_safe: queried with the anon client by /u/[username]
-- (Places section silently empty since 20260525000001 shipped).
grant select on public.profile_places_safe to anon, authenticated;
grant select on public.meeting_places_safe to anon, authenticated;
grant select on public.stakeholders_safe         to authenticated;
grant select on public.digest_subscriptions_safe to authenticated;

-- ============================================================
-- Engagement accessories (C5/C6) — comment/react/follow/save paths
-- ============================================================
grant select on public.comments to anon, authenticated;
grant insert, update on public.comments to authenticated;

grant select on public.reactions to anon, authenticated;
grant insert, delete on public.reactions to authenticated;

grant select on public.user_follows to authenticated;  -- owner-only SELECT policy
grant insert, delete on public.user_follows to authenticated;

grant select on public.endorsements to anon, authenticated;
grant insert, update on public.endorsements to authenticated;

grant select on public.media to anon, authenticated;
grant insert on public.media to authenticated;

grant select on public.entity_relations to anon, authenticated;
grant insert, update on public.entity_relations to authenticated;

grant select on public.revisions to authenticated;  -- editor/moderator-gated

-- Anonymous-capable trackers (policies allow user_id IS NULL)
grant select on public.share_events to authenticated;
grant insert on public.share_events to anon, authenticated;
grant select on public.share_attributions to authenticated;
grant select on public.referral_clickthroughs to authenticated;
grant insert on public.referral_clickthroughs to anon, authenticated;

-- Moderation
grant select on public.flags to authenticated;  -- reporter/moderator-gated
grant insert on public.flags to anon, authenticated;  -- anonymous reports allowed
grant select, insert on public.moderation_actions to authenticated;  -- can_moderate()-gated

-- ============================================================
-- i18n sidecars + taxonomy reference (public read, editorial write)
-- ============================================================
grant select on public.categories_i18n to anon, authenticated;
grant insert, update on public.categories_i18n to authenticated;
grant select on public.category_meta to anon, authenticated;
grant insert, update on public.category_meta to authenticated;
grant select on public.tags_i18n to anon, authenticated;
grant insert, update on public.tags_i18n to authenticated;
grant select on public.localities_i18n to anon, authenticated;
grant insert, update on public.localities_i18n to authenticated;
grant select on public.profiles_i18n to anon, authenticated;
grant insert, update, delete on public.profiles_i18n to authenticated;

-- ============================================================
-- Location (C3)
-- ============================================================
grant select on public.planning_regions to anon, authenticated;
grant insert, update on public.planning_regions to authenticated;
grant select on public.locality_planning_regions to anon, authenticated;
grant insert, update on public.locality_planning_regions to authenticated;
grant select on public.locality_disambiguations to anon, authenticated;
grant insert, update on public.locality_disambiguations to authenticated;

-- ============================================================
-- Identity & personalization (C1)
-- ============================================================
grant select on public.user_interests to authenticated;     -- owner/super_admin
grant select on public.user_preferences to authenticated;   -- owner-only
grant insert, update on public.user_preferences to authenticated;
grant select on public.notifications to authenticated;      -- owner-only
grant update, delete on public.notifications to authenticated;
grant select on public.invites to authenticated;             -- inviter/editorial
grant insert, update on public.invites to authenticated;
grant select on public.digest_subscriptions to authenticated;
grant insert on public.digest_subscriptions to anon, authenticated;  -- anonymous signup arm
grant update, delete on public.digest_subscriptions to authenticated;
grant select on public.persona_definitions to anon, authenticated;
grant insert, update, delete on public.persona_definitions to authenticated;  -- super_admin-gated
grant select on public.stakeholder_members to authenticated;  -- owner/member-gated
grant insert, update, delete on public.stakeholder_members to authenticated;

-- ============================================================
-- Authority & trust (C2)
-- ============================================================
grant select on public.authority_credentials to anon, authenticated;
grant insert, update on public.authority_credentials to authenticated;
grant select on public.user_trust_metrics to anon, authenticated;

-- ============================================================
-- Content extras (C4)
-- ============================================================
grant select on public.content_features to anon, authenticated;
grant insert, update on public.content_features to authenticated;
grant select on public.retrospectives to anon, authenticated;
grant insert, update on public.retrospectives to authenticated;
grant select, insert, update on public.content_duplicate_suggestions to authenticated;

-- ============================================================
-- Local circles & meeting places (C9)
-- ============================================================
grant select on public.local_circle_members to anon, authenticated;
grant insert, update on public.local_circle_members to authenticated;
grant select on public.local_circle_meetups to anon, authenticated;
grant insert, update on public.local_circle_meetups to authenticated;
grant select on public.local_circle_meetup_rsvps to authenticated;  -- owner/member-gated
grant insert, update, delete on public.local_circle_meetup_rsvps to authenticated;
grant select on public.meeting_places to anon, authenticated;
grant insert, update on public.meeting_places to authenticated;

-- ============================================================
-- Profiles extras
-- ============================================================
grant select on public.profile_places to anon, authenticated;  -- is_public arm
grant insert, update, delete on public.profile_places to authenticated;
grant select on public.stakeholder_branches to anon, authenticated;
grant insert, update, delete on public.stakeholder_branches to authenticated;

-- ============================================================
-- Saathi & leadership (C12/C13)
-- ============================================================
grant select on public.sevaleader_profiles to anon, authenticated;
grant select on public.saathi_assignments to anon, authenticated;
grant select on public.seva_hours_ledger to authenticated;  -- owner-only
grant select on public.saathi_interest_signals to authenticated;  -- own/editorial
grant insert on public.saathi_interest_signals to anon, authenticated;  -- public interest form
grant select on public.certificates to anon, authenticated;  -- public verify page

-- ============================================================
-- Support (C14) & crisis (C15)
-- ============================================================
grant select on public.support_tickets to authenticated;  -- reporter-gated
grant insert on public.support_tickets to authenticated;
grant select on public.support_ticket_messages to authenticated;
grant insert on public.support_ticket_messages to authenticated;
grant select on public.crisis_events to anon, authenticated;

-- ============================================================
-- Payments & membership (C17) — owner-scoped reads only; writes stay
-- service-role (non-custody rule 6 unaffected: RLS limits rows to owner)
-- ============================================================
grant select on public.membership_tiers to anon, authenticated;  -- public pricing
grant select on public.membership_addons to authenticated;  -- owner-only
grant select on public.subscriptions to authenticated;       -- owner-only
grant select on public.wallets to authenticated;              -- owner-only
grant select on public.transactions to authenticated;         -- owner-via-wallet
grant select on public.donation_referrals to authenticated;   -- referrer/donor-only
grant insert on public.donation_referrals to authenticated;

-- ============================================================
-- Points & claims (C23), affiliates
-- ============================================================
grant select on public.points_ledger to authenticated;  -- owner-only
grant select on public.claims to authenticated;          -- claimant-only
grant insert on public.claims to authenticated;
grant select on public.affiliate_referrals to authenticated;  -- referrer/editorial

-- ============================================================
-- Help & feature requests
-- ============================================================
grant select on public.help_articles to anon, authenticated;
grant insert, update, delete on public.help_articles to authenticated;  -- editorial-gated
grant select on public.feature_requests to anon, authenticated;
grant insert, update, delete on public.feature_requests to authenticated;
grant select on public.feature_request_votes to anon, authenticated;
grant insert, delete on public.feature_request_votes to authenticated;
grant select on public.feature_request_comments to anon, authenticated;
grant insert, update on public.feature_request_comments to authenticated;

-- ============================================================
-- System reference (authenticated-read per policy)
-- ============================================================
grant select on public.system_config to authenticated;
grant select on public.system_thresholds to authenticated;
grant select on public.stage_slas to authenticated;
grant select on public.ai_suggestion_kinds to anon, authenticated;

-- Intentionally NOT granted (service-role only): editorial_inbox, embeddings,
-- webhook_events, rate_limit_counters, rate_limit_policies, seed_runs,
-- partition children (*_2026_*; access goes through granted parents), and
-- problem_stakeholders (P1 leftover: RLS enabled, zero policies — dead table,
-- candidate for a drop migration after a data check).
