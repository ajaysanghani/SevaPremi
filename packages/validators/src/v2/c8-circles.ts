/**
 * v2 Validators · Cluster 8 · Missions + Action Circles
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Mission enums
// ---------------------------------------------------------------------------
export const MissionStatusEnum = z.enum(['draft', 'active', 'stalled', 'completed', 'archived']);
export type MissionStatus = z.infer<typeof MissionStatusEnum>;

export const MissionScopeLayerEnum = z.enum(['district', 'state', 'macro_region', 'national']);
export type MissionScopeLayer = z.infer<typeof MissionScopeLayerEnum>;

export const MissionInitiatorKindEnum = z.enum([
  'govt_body',
  'ngo',
  'individual',
  'corporate',
  'school',
  'other',
]);
export type MissionInitiatorKind = z.infer<typeof MissionInitiatorKindEnum>;

export const MissionVisibilityEnum = z.enum(['public', 'invited']);
export type MissionVisibility = z.infer<typeof MissionVisibilityEnum>;

export const MissionSolutionBlueprintRoleEnum = z.enum(['anchor', 'recommended', 'adopted']);
export type MissionSolutionBlueprintRole = z.infer<typeof MissionSolutionBlueprintRoleEnum>;

// ---------------------------------------------------------------------------
// missions insert / select
// ---------------------------------------------------------------------------
export const MissionInsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(200),
  name: z.string().min(1).max(300),
  descriptionMd: z.string().optional(),
  goalMd: z.string().optional(),
  ownerProfileId: z.string().uuid().optional(),
  localityId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  scopeLayer: MissionScopeLayerEnum.optional(),
  initiatorKind: MissionInitiatorKindEnum.optional(),
  coverBucket: z.string().optional(),
  coverKey: z.string().optional(),
  coverVisibility: z.enum(['public', 'private', 'pii']).optional(),
  status: MissionStatusEnum.default('draft'),
  currentStage: z.string().max(80).optional(),
  stageEnteredAt: z.date().optional(),
  visibility: MissionVisibilityEnum.default('public'),
  primarySolutionBlueprintId: z.string().uuid().optional(),
  replicatedFromMissionId: z.string().uuid().optional(),
  targetEndAt: z.date().optional(),
  createdBy: z.string().uuid(),
});
export type MissionInsert = z.infer<typeof MissionInsertSchema>;

export const MissionSelectSchema = MissionInsertSchema.extend({
  id: z.string().uuid(),
  tagsCache: z.array(z.string()).default([]),
  circleCount: z.number().int().min(0).default(0),
  memberCount: z.number().int().min(0).default(0),
  problemCount: z.number().int().min(0).default(0),
  likeCount: z.number().int().min(0).default(0),
  saveCount: z.number().int().min(0).default(0),
  shareCount: z.number().int().min(0).default(0),
  commentCount: z.number().int().min(0).default(0),
  followerCount: z.number().int().min(0).default(0),
  viewCount: z.number().int().min(0).default(0),
  deletedAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type MissionSelect = z.infer<typeof MissionSelectSchema>;

// ---------------------------------------------------------------------------
// mission_solution_blueprints insert / select
// ---------------------------------------------------------------------------
export const MissionSolutionBlueprintInsertSchema = z.object({
  missionId: z.string().uuid(),
  contentId: z.string().uuid(),
  role: MissionSolutionBlueprintRoleEnum.default('recommended'),
  position: z.number().int().min(0).default(0),
  addedBy: z.string().uuid(),
});
export type MissionSolutionBlueprintInsert = z.infer<typeof MissionSolutionBlueprintInsertSchema>;

export const MissionSolutionBlueprintSelectSchema = MissionSolutionBlueprintInsertSchema.extend({
  addedAt: z.date(),
});
export type MissionSolutionBlueprintSelect = z.infer<typeof MissionSolutionBlueprintSelectSchema>;

// ---------------------------------------------------------------------------
// Action Circle enums
// ---------------------------------------------------------------------------
export const ActionCircleStatusEnum = z.enum([
  'draft',
  'recruiting',
  'running',
  'completed',
  'archived',
  'stalled',
]);
export type ActionCircleStatus = z.infer<typeof ActionCircleStatusEnum>;

export const ActionCircleVisibilityEnum = z.enum(['public', 'invited']);
export type ActionCircleVisibility = z.infer<typeof ActionCircleVisibilityEnum>;

export const ActionCircleMemberRoleEnum = z.enum([
  'leader',
  'coordinator',
  'contributor',
  'volunteer',
]);
export type ActionCircleMemberRole = z.infer<typeof ActionCircleMemberRoleEnum>;

export const SubprojectKindEnum = z.enum([
  'research',
  'funding',
  'events',
  'promotion',
  'outreach',
  'advocacy',
  'monitoring',
  'legal_action',
  'procurement',
  'other',
]);
export type SubprojectKind = z.infer<typeof SubprojectKindEnum>;

export const SubprojectStatusEnum = z.enum(['draft', 'active', 'completed', 'archived']);
export type SubprojectStatus = z.infer<typeof SubprojectStatusEnum>;

export const TaskKindEnum = z.enum([
  'crowdfund',
  'vendor_hire',
  'volunteer',
  'docs',
  'event',
  'outreach',
  'other',
]);
export type TaskKind = z.infer<typeof TaskKindEnum>;

export const CircleObstacleCategoryEnum = z.enum([
  'funding',
  'regulatory',
  'stakeholder_unresponsive',
  'data_missing',
  'community_disagreement',
  'expertise_gap',
  'unclear_ownership',
  'other',
]);
export type CircleObstacleCategory = z.infer<typeof CircleObstacleCategoryEnum>;

export const ImpactMetricEntityTypeEnum = z.enum([
  'action_circle',
  'content',
  'subproject',
  'mission',
]);
export type ImpactMetricEntityType = z.infer<typeof ImpactMetricEntityTypeEnum>;

export const StageTransitionEntityTypeEnum = z.enum(['content', 'action_circle', 'mission']);
export type StageTransitionEntityType = z.infer<typeof StageTransitionEntityTypeEnum>;

// ---------------------------------------------------------------------------
// action_circles
// ---------------------------------------------------------------------------
export const ActionCircleInsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(200),
  name: z.string().min(1).max(300),
  descriptionMd: z.string().optional(),
  anchorSolutionId: z.string().uuid().optional(),
  localityId: z.string().uuid().optional(),
  layer: z.string().max(50).optional(),
  coverBucket: z.string().optional(),
  coverKey: z.string().optional(),
  coverVisibility: z.enum(['public', 'private', 'pii']).optional(),
  status: ActionCircleStatusEnum.default('draft'),
  currentStage: z.string().max(80).optional(),
  visibility: ActionCircleVisibilityEnum.default('public'),
  isOpen: z.boolean().default(true),
  missionId: z.string().uuid().optional(),
  createdBy: z.string().uuid(),
});
export type ActionCircleInsert = z.infer<typeof ActionCircleInsertSchema>;

// ---------------------------------------------------------------------------
// Create form input (user-facing; simpler than the full insert schema)
// ---------------------------------------------------------------------------
export const createActionCircleInput = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').max(200),
  descriptionMd: z.string().max(5000).optional(),
  localityId: z.string().uuid().optional().or(z.literal('')),
  anchorSolutionId: z.string().uuid().optional().or(z.literal('')),
  // P3.13 Slice 4: prefilled when starting a circle from a blueprint that anchors a
  // mission, so the new circle links straight to that mission.
  missionId: z.string().uuid().optional().or(z.literal('')),
});
export type CreateActionCircleInput = z.infer<typeof createActionCircleInput>;

export const ActionCircleSelectSchema = ActionCircleInsertSchema.extend({
  id: z.string().uuid(),
  changeleaderCount: z.number().int().min(0).default(0),
  memberCount: z.number().int().min(0).default(0),
  likeCount: z.number().int().min(0).default(0),
  shareCount: z.number().int().min(0).default(0),
  stageEnteredAt: z.date().optional(),
  deletedAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ActionCircleSelect = z.infer<typeof ActionCircleSelectSchema>;

// ---------------------------------------------------------------------------
// action_circle_members
// ---------------------------------------------------------------------------
export const ActionCircleMemberInsertSchema = z.object({
  circleId: z.string().uuid(),
  profileId: z.string().uuid(),
  role: ActionCircleMemberRoleEnum.default('contributor'),
  invitedBy: z.string().uuid().optional(),
});
export type ActionCircleMemberInsert = z.infer<typeof ActionCircleMemberInsertSchema>;

export const ActionCircleMemberSelectSchema = ActionCircleMemberInsertSchema.extend({
  joinedAt: z.date(),
  leftAt: z.date().optional(),
});
export type ActionCircleMemberSelect = z.infer<typeof ActionCircleMemberSelectSchema>;

// ---------------------------------------------------------------------------
// action_circle_problems
// ---------------------------------------------------------------------------
export const ActionCircleProblemInsertSchema = z.object({
  circleId: z.string().uuid(),
  contentId: z.string().uuid(),
  role: z.string().max(80).optional(),
  addedBy: z.string().uuid(),
});
export type ActionCircleProblemInsert = z.infer<typeof ActionCircleProblemInsertSchema>;

export const ActionCircleProblemSelectSchema = ActionCircleProblemInsertSchema.extend({
  addedAt: z.date(),
});
export type ActionCircleProblemSelect = z.infer<typeof ActionCircleProblemSelectSchema>;

// ---------------------------------------------------------------------------
// subprojects
// ---------------------------------------------------------------------------
export const SubprojectInsertSchema = z.object({
  id: z.string().uuid().optional(),
  circleId: z.string().uuid(),
  kind: SubprojectKindEnum,
  name: z.string().min(1).max(300),
  goalMd: z.string().optional(),
  leadProfileId: z.string().uuid().optional(),
  status: SubprojectStatusEnum.default('draft'),
  budgetPaise: z.number().int().min(0).optional(),
  startedAt: z.date().optional(),
  completedAt: z.date().optional(),
});
export type SubprojectInsert = z.infer<typeof SubprojectInsertSchema>;

export const SubprojectSelectSchema = SubprojectInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type SubprojectSelect = z.infer<typeof SubprojectSelectSchema>;

// ---------------------------------------------------------------------------
// milestones
// ---------------------------------------------------------------------------
export const MilestoneInsertSchema = z.object({
  id: z.string().uuid().optional(),
  circleId: z.string().uuid(),
  subprojectId: z.string().uuid().optional(),
  title: z.string().min(1).max(300),
  descriptionMd: z.string().optional(),
  targetDate: z.string().optional(),
  completedAt: z.date().optional(),
  evidenceContentId: z.string().uuid().optional(),
  status: z.string().max(50).default('pending'),
  createdBy: z.string().uuid(),
});
export type MilestoneInsert = z.infer<typeof MilestoneInsertSchema>;

export const MilestoneSelectSchema = MilestoneInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type MilestoneSelect = z.infer<typeof MilestoneSelectSchema>;

// ---------------------------------------------------------------------------
// tasks
// ---------------------------------------------------------------------------
export const TaskInsertSchema = z.object({
  id: z.string().uuid().optional(),
  circleId: z.string().uuid(),
  subprojectId: z.string().uuid().optional(),
  milestoneId: z.string().uuid().optional(),
  title: z.string().min(1).max(300),
  kind: TaskKindEnum.default('other'),
  assigneeProfileId: z.string().uuid().optional(),
  status: z.string().max(50).default('open'),
  dueOn: z.string().optional(),
  createdBy: z.string().uuid(),
});
export type TaskInsert = z.infer<typeof TaskInsertSchema>;

export const TaskSelectSchema = TaskInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type TaskSelect = z.infer<typeof TaskSelectSchema>;

// ---------------------------------------------------------------------------
// User-facing create schemas (server fills circleId + createdBy)
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Circle stage machine
// ---------------------------------------------------------------------------
export const CIRCLE_STAGES = ['forming', 'active', 'stalled', 'closed'] as const;
export type CircleStage = (typeof CIRCLE_STAGES)[number];

export const advanceStageInput = z.object({
  toStage: z.enum(CIRCLE_STAGES),
  reason: z.string().max(500).optional(),
});
export type AdvanceStageInput = z.infer<typeof advanceStageInput>;

// ---------------------------------------------------------------------------
// Impact metrics
// ---------------------------------------------------------------------------
export const recordImpactInput = z.object({
  metricName: z.string().min(1, 'Metric name required').max(100, 'Too long'),
  value: z.number({ required_error: 'Value required', invalid_type_error: 'Must be a number' }),
  unit: z.string().max(50).optional(),
});
export type RecordImpactInput = z.infer<typeof recordImpactInput>;

// ---------------------------------------------------------------------------
// User-facing create schemas (server fills circleId + createdBy)
// ---------------------------------------------------------------------------
export const createSubprojectInput = z.object({
  name: z.string().min(1, 'Name required').max(200, 'Too long'),
  kind: SubprojectKindEnum,
  goalMd: z.string().max(2000).optional(),
  budgetInr: z.number().int().min(0, 'Budget must be ≥ 0').optional(),
});
export type CreateSubprojectInput = z.infer<typeof createSubprojectInput>;

export const createMilestoneInput = z.object({
  title: z.string().min(1, 'Title required').max(200, 'Too long'),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format')
    .optional()
    .or(z.literal('')),
  subprojectId: z.string().uuid().optional().or(z.literal('')),
  budgetInr: z.number().int().min(0, 'Budget must be ≥ 0').optional(),
});
export type CreateMilestoneInput = z.infer<typeof createMilestoneInput>;

export const createTaskInput = z.object({
  title: z.string().min(1, 'Task title required').max(200, 'Too long'),
  kind: TaskKindEnum.default('other'),
  assigneeProfileId: z.string().uuid().optional().or(z.literal('')),
  dueOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format')
    .optional()
    .or(z.literal('')),
  milestoneId: z.string().uuid().optional().or(z.literal('')),
  subprojectId: z.string().uuid().optional().or(z.literal('')),
  budgetInr: z.number().int().min(0, 'Budget must be ≥ 0').optional(),
});
export type CreateTaskInput = z.infer<typeof createTaskInput>;

// ---------------------------------------------------------------------------
// circle_obstacles
// ---------------------------------------------------------------------------
export const CircleObstacleInsertSchema = z.object({
  id: z.string().uuid().optional(),
  circleId: z.string().uuid(),
  category: CircleObstacleCategoryEnum.default('other'),
  description: z.string().optional(),
  reportedBy: z.string().uuid(),
  resolvedAt: z.date().optional(),
});
export type CircleObstacleInsert = z.infer<typeof CircleObstacleInsertSchema>;

export const CircleObstacleSelectSchema = CircleObstacleInsertSchema.extend({
  id: z.string().uuid(),
  reportedAt: z.date(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type CircleObstacleSelect = z.infer<typeof CircleObstacleSelectSchema>;

// ---------------------------------------------------------------------------
// Mission create form input (user-facing; simpler than the full insert schema)
// ---------------------------------------------------------------------------
export const createMissionInput = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').max(200),
  descriptionMd: z.string().max(5000).optional(),
  goalMd: z.string().max(5000).optional(),
  localityId: z.string().uuid().optional().or(z.literal('')),
  scopeLayer: MissionScopeLayerEnum.optional().or(z.literal('')),
  initiatorKind: MissionInitiatorKindEnum.optional().or(z.literal('')),
  targetEndAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format')
    .optional()
    .or(z.literal('')),
  visibility: MissionVisibilityEnum.default('public'),
});
export type CreateMissionInput = z.infer<typeof createMissionInput>;

// Replicate mission input (Slice 7)
export const replicateMissionInput = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').max(200),
  localityId: z.string().uuid().optional().or(z.literal('')),
  scopeLayer: MissionScopeLayerEnum.optional().or(z.literal('')),
  descriptionMd: z.string().max(5000).optional(),
  visibility: MissionVisibilityEnum.default('public'),
});
export type ReplicateMissionInput = z.infer<typeof replicateMissionInput>;

// Admin status-move input
export const moveMissionStatusInput = z.object({
  missionId: z.string().uuid(),
  toStatus: MissionStatusEnum,
  reason: z.string().max(500).optional(),
});
export type MoveMissionStatusInput = z.infer<typeof moveMissionStatusInput>;

// Circle link / unlink input
export const linkCircleToMissionInput = z.object({
  circleId: z.string().uuid(),
  missionId: z.string().uuid().optional(),
});
export type LinkCircleToMissionInput = z.infer<typeof linkCircleToMissionInput>;

// ---------------------------------------------------------------------------
// Slice 3: solution-blueprint curation inputs
// ---------------------------------------------------------------------------
export const attachSolutionBlueprintInput = z.object({
  missionId: z.string().uuid(),
  contentSlug: z.string().min(1).max(200),
  role: MissionSolutionBlueprintRoleEnum.default('recommended'),
  position: z.number().int().min(0).default(0),
});
export type AttachSolutionBlueprintInput = z.infer<typeof attachSolutionBlueprintInput>;

export const detachSolutionBlueprintInput = z.object({
  missionId: z.string().uuid(),
  contentId: z.string().uuid(),
});
export type DetachSolutionBlueprintInput = z.infer<typeof detachSolutionBlueprintInput>;

export const reorderSolutionBlueprintInput = z.object({
  missionId: z.string().uuid(),
  contentId: z.string().uuid(),
  position: z.number().int().min(0),
});
export type ReorderSolutionBlueprintInput = z.infer<typeof reorderSolutionBlueprintInput>;

export const setPrimaryTemplateInput = z.object({
  missionId: z.string().uuid(),
  contentId: z.string().uuid().optional(),
});
export type SetPrimaryTemplateInput = z.infer<typeof setPrimaryTemplateInput>;

// ---------------------------------------------------------------------------
// Slice 4: engagement inputs (follow/comment/react on missions)
// ---------------------------------------------------------------------------
export const addMissionCommentInput = z.object({
  bodyMd: z.string().min(1, 'Comment required').max(5000, 'Too long'),
  parentCommentId: z.string().uuid().optional(),
});
export type AddMissionCommentInput = z.infer<typeof addMissionCommentInput>;

export const addMissionReactionInput = z.object({
  kind: z.enum(['like', 'save', 'share']),
});
export type AddMissionReactionInput = z.infer<typeof addMissionReactionInput>;

export const fundMissionInput = z.object({
  missionId: z.string().uuid(),
  ngoStakeholderId: z.string().uuid(),
});
export type FundMissionInput = z.infer<typeof fundMissionInput>;

export const followMissionInput = z.object({
  missionId: z.string().uuid(),
});
export type FollowMissionInput = z.infer<typeof followMissionInput>;

export const removeMissionReactionInput = z.object({
  missionId: z.string().uuid(),
  kind: z.enum(['like', 'save', 'share']),
});
export type RemoveMissionReactionInput = z.infer<typeof removeMissionReactionInput>;

// ---------------------------------------------------------------------------
// impact_metrics
// ---------------------------------------------------------------------------
export const ImpactMetricInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: ImpactMetricEntityTypeEnum,
  entityId: z.string().uuid(),
  metricName: z.string().min(1).max(200),
  value: z.number(),
  unit: z.string().max(50).optional(),
  sdgTargetId: z.string().uuid().optional(),
  verifierId: z.string().uuid().optional(),
  recordedAt: z.date().optional(),
});
export type ImpactMetricInsert = z.infer<typeof ImpactMetricInsertSchema>;

export const ImpactMetricSelectSchema = ImpactMetricInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type ImpactMetricSelect = z.infer<typeof ImpactMetricSelectSchema>;

// ---------------------------------------------------------------------------
// stage_transitions
// ---------------------------------------------------------------------------
export const StageTransitionInsertSchema = z.object({
  id: z.string().uuid().optional(),
  entityType: StageTransitionEntityTypeEnum,
  entityId: z.string().uuid(),
  fromStage: z.string().max(80).optional(),
  toStage: z.string().min(1).max(80),
  occurredAt: z.date().optional(),
  actorId: z.string().uuid().optional(),
  reason: z.string().max(2000).optional(),
});
export type StageTransitionInsert = z.infer<typeof StageTransitionInsertSchema>;

export const StageTransitionSelectSchema = StageTransitionInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
});
export type StageTransitionSelect = z.infer<typeof StageTransitionSelectSchema>;

// ---------------------------------------------------------------------------
// Attach an organisation (stakeholder) to an action circle — P3.10 Slice 4.
// Relations a circle leader may assign are a safe subset of
// entity_stakeholders.relation (no 'responsible'/'affected' — those are
// editorial/civic-mapping concerns, not member-assignable).
// ---------------------------------------------------------------------------
export const CircleOrgRelationEnum = z.enum(['contributor', 'supporter', 'funder']);
export type CircleOrgRelation = z.infer<typeof CircleOrgRelationEnum>;

export const attachOrganizationInput = z.object({
  circleId: z.string().uuid(),
  stakeholderId: z.string().uuid(),
  relation: CircleOrgRelationEnum.default('contributor'),
});
export type AttachOrganizationInput = z.infer<typeof attachOrganizationInput>;

// Detach allows any relation currently on the row (a leader may remove an
// association regardless of who/what set its relation), but still validates the
// shape crossing the trust boundary.
export const detachOrganizationInput = z.object({
  stakeholderId: z.string().uuid(),
  relation: z.enum(['contributor', 'supporter', 'funder', 'responsible', 'affected']),
});
export type DetachOrganizationInput = z.infer<typeof detachOrganizationInput>;
