/**
 * v2 Validators · Cluster 2 · Authority, roles & trust
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const AuthorityCredentialKindEnum = z.enum([
  'verified_doctor',
  'verified_lawyer',
  'verified_engineer',
  'verified_teacher',
  'verified_journalist',
  'verified_accountant',
  'verified_researcher',
  'verified_social_worker',
  'public_figure',
  'media_outlet',
  'local_authority',
  'ngo_official',
  'gov_official',
  'verified_farmer',
  'verified_nurse',
  'verified_architect',
]);
export type AuthorityCredentialKind = z.infer<typeof AuthorityCredentialKindEnum>;

export const PlatformRoleEnum = z.enum([
  'super_admin',
  'content_admin',
  'moderator',
  'limits_admin',
  'saathi_admin',
  'verifier',
  'steward',
]);
export type PlatformRoleKind = z.infer<typeof PlatformRoleEnum>;

/**
 * Units that can carry a `unit_admin_<slug>` role. Mirrors the 8 revenue units;
 * the DB CHECK accepts any `unit_admin_%`, but the grant UI only offers these.
 */
export const UnitAdminSlugEnum = z.enum([
  'membership',
  'milan',
  'yatra',
  'swavikas',
  'kendra',
  'saathi',
  'mentor',
  'sevashop',
]);
export type UnitAdminSlug = z.infer<typeof UnitAdminSlugEnum>;

const UNIT_ADMIN_PATTERN =
  /^unit_admin_(membership|milan|yatra|swavikas|kendra|saathi|mentor|sevashop)$/;

/**
 * A grantable role string: any PlatformRoleEnum member, or a scoped
 * `unit_admin_<slug>` composed from UnitAdminSlugEnum. Matches the widened DB
 * CHECK in 20260528000001_v2_unit_admin_helpers.sql.
 */
export const GrantableRoleSchema = z
  .string()
  .refine((v) => PlatformRoleEnum.safeParse(v).success || UNIT_ADMIN_PATTERN.test(v), {
    message: 'Unknown role.',
  });
export type GrantableRole = z.infer<typeof GrantableRoleSchema>;

export const EndorsementKindEnum = z.enum([
  'validate',
  'verify_local',
  'amplify',
  'fund_committed',
]);
export type EndorsementKind = z.infer<typeof EndorsementKindEnum>;

export const EndorsementEntityTypeEnum = z.enum([
  'content',
  'action_circle',
  'organization',
  'stakeholder',
]);
export type EndorsementEntityType = z.infer<typeof EndorsementEntityTypeEnum>;

const StorageVisibilityEnum = z.enum(['public', 'private', 'pii']);

// ---------------------------------------------------------------------------
// authority_credentials
// ---------------------------------------------------------------------------
export const AuthorityCredentialInsertSchema = z.object({
  id: z.string().uuid().optional(),
  userId: z.string().uuid(),
  kind: AuthorityCredentialKindEnum,
  scope: z.string().max(200).optional(),
  evidenceBucket: z.string().optional(),
  evidenceKey: z.string().optional(),
  evidenceVisibility: StorageVisibilityEnum.optional(),
  verifiedBy: z.string().uuid().optional(),
  verifiedAt: z.date().optional(),
  revokedAt: z.date().optional(),
  expiresAt: z.date().optional(),
  sourceTrackId: z.string().uuid().optional(),
  notes: z.string().max(2000).optional(),
});
export type AuthorityCredentialInsert = z.infer<typeof AuthorityCredentialInsertSchema>;

export const AuthorityCredentialSelectSchema = AuthorityCredentialInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type AuthorityCredentialSelect = z.infer<typeof AuthorityCredentialSelectSchema>;

// ---------------------------------------------------------------------------
// platform_roles
// ---------------------------------------------------------------------------
export const PlatformRoleInsertSchema = z.object({
  id: z.string().uuid().optional(),
  userId: z.string().uuid(),
  role: PlatformRoleEnum,
  scopeLocalityId: z.string().uuid().optional(),
  scopeLanguage: z.string().max(20).optional(),
  scopeCategory: z.string().max(100).optional(),
  grantedBy: z.string().uuid(),
  revokedAt: z.date().optional(),
});
export type PlatformRoleInsert = z.infer<typeof PlatformRoleInsertSchema>;

export const PlatformRoleSelectSchema = PlatformRoleInsertSchema.extend({
  id: z.string().uuid(),
  grantedAt: z.date(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type PlatformRoleSelect = z.infer<typeof PlatformRoleSelectSchema>;

// ---------------------------------------------------------------------------
// Role & Access Manager (super_admin UI) — grant / revoke inputs
// `grantedBy` is set server-side from the session, never trusted from client.
// ---------------------------------------------------------------------------
export const GrantPlatformRoleSchema = z.object({
  userId: z.string().uuid(),
  role: GrantableRoleSchema,
  scopeCategory: z.string().max(100).optional(),
  scopeLocalityId: z.string().uuid().optional(),
  scopeLanguage: z.string().max(20).optional(),
});
export type GrantPlatformRoleInput = z.infer<typeof GrantPlatformRoleSchema>;

export const RevokePlatformRoleSchema = z.object({
  roleId: z.string().uuid(),
});
export type RevokePlatformRoleInput = z.infer<typeof RevokePlatformRoleSchema>;

// ---------------------------------------------------------------------------
// endorsements
// ---------------------------------------------------------------------------
export const EndorsementInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: EndorsementEntityTypeEnum,
  entityId: z.string().uuid(),
  userId: z.string().uuid(),
  kind: EndorsementKindEnum,
  evidenceBucket: z.string().optional(),
  evidenceKey: z.string().optional(),
  evidenceVisibility: StorageVisibilityEnum.optional(),
  comment: z.string().max(5000).optional(),
  weight: z.number().positive().default(1),
  geoLat: z.number().min(-90).max(90).optional(),
  geoLng: z.number().min(-180).max(180).optional(),
  revokedAt: z.date().optional(),
});
export type EndorsementInsert = z.infer<typeof EndorsementInsertSchema>;

export const EndorsementSelectSchema = EndorsementInsertSchema.extend({
  id: z.string().uuid(),
  grantedAt: z.date(),
  createdAt: z.date(),
});
export type EndorsementSelect = z.infer<typeof EndorsementSelectSchema>;

// ---------------------------------------------------------------------------
// user_trust_metrics
// ---------------------------------------------------------------------------
export const UserTrustMetricsInsertSchema = z.object({
  userId: z.string().uuid(),
  badgesCount: z.number().int().min(0).default(0),
  problemsReported: z.number().int().min(0).default(0),
  validationsGiven: z.number().int().min(0).default(0),
  missionsLed: z.number().int().min(0).default(0),
  missionsSucceeded: z.number().int().min(0).default(0),
  endorsementsReceivedWeighted: z.number().min(0).default(0),
  score: z.number().min(0).default(0),
  breakdown: z.record(z.unknown()).default({}),
  lastComputedAt: z.date().optional(),
});
export type UserTrustMetricsInsert = z.infer<typeof UserTrustMetricsInsertSchema>;

export const UserTrustMetricsSelectSchema = UserTrustMetricsInsertSchema.extend({
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type UserTrustMetricsSelect = z.infer<typeof UserTrustMetricsSelectSchema>;
