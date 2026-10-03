/**
 * v2 Schema · Cluster 8 · Action Circles / Missions
 * Tables: missions, mission_solution_blueprints,
 *         action_circles, action_circle_members, action_circle_problems,
 *         subprojects, milestones, tasks, circle_obstacles,
 *         impact_metrics, stage_transitions
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  smallint,
  bigint,
  numeric,
  primaryKey,
  index,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// missions — strategic parent of action_circles (C8; ADR 006)
// ---------------------------------------------------------------------------
export const missions = pgTable(
  'missions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    descriptionMd: text('description_md'),
    goalMd: text('goal_md'),
    ownerProfileId: uuid('owner_profile_id'),
    localityId: uuid('locality_id'),
    categoryId: uuid('category_id'),
    scopeLayer: text('scope_layer'),
    initiatorKind: text('initiator_kind'),
    coverBucket: text('cover_bucket'),
    coverKey: text('cover_key'),
    coverVisibility: text('cover_visibility'),
    status: text('status').notNull().default('draft'),
    currentStage: text('current_stage'),
    stageEnteredAt: tstz('stage_entered_at'),
    visibility: text('visibility').notNull().default('public'),
    primarySolutionBlueprintId: uuid('primary_solution_blueprint_id'),
    replicatedFromMissionId: uuid('replicated_from_mission_id'),
    targetEndAt: tstz('target_end_at'),
    tagsCache: text('tags_cache').array().notNull().default([]),
    circleCount: integer('circle_count').notNull().default(0),
    memberCount: integer('member_count').notNull().default(0),
    problemCount: integer('problem_count').notNull().default(0),
    likeCount: integer('like_count').notNull().default(0),
    saveCount: integer('save_count').notNull().default(0),
    shareCount: integer('share_count').notNull().default(0),
    commentCount: integer('comment_count').notNull().default(0),
    followerCount: integer('follower_count').notNull().default(0),
    viewCount: integer('view_count').notNull().default(0),
    createdBy: uuid('created_by').notNull(),
    deletedAt: tstz('deleted_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxSlug: index('missions_slug_idx').on(t.slug),
    idxStatusScopeLocality: index('missions_status_scope_locality_idx').on(
      t.status,
      t.scopeLayer,
      t.localityId,
    ),
    idxStage: index('missions_stage_idx').on(t.currentStage),
    idxCategory: index('missions_category_idx').on(t.categoryId),
  }),
);

export type Mission = typeof missions.$inferSelect;
export type NewMission = typeof missions.$inferInsert;

// ---------------------------------------------------------------------------
// mission_solution_blueprints — M:N mission ↔ solution blueprint
// ---------------------------------------------------------------------------
export const missionSolutionBlueprints = pgTable(
  'mission_solution_blueprints',
  {
    missionId: uuid('mission_id').notNull(),
    contentId: uuid('content_id').notNull(),
    role: text('role').notNull().default('recommended'),
    position: integer('position').notNull().default(0),
    addedBy: uuid('added_by').notNull(),
    addedAt: tstz('added_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.missionId, t.contentId] }),
    idxMission: index('mission_solution_blueprints_mission_idx').on(t.missionId, t.position),
  }),
);

export type MissionSolutionBlueprint = typeof missionSolutionBlueprints.$inferSelect;
export type NewMissionSolutionBlueprint = typeof missionSolutionBlueprints.$inferInsert;

// ---------------------------------------------------------------------------
// action_circles — local execution unit (NEW; E5)
// ---------------------------------------------------------------------------
export const actionCircles = pgTable(
  'action_circles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    descriptionMd: text('description_md'),
    anchorSolutionId: uuid('anchor_solution_id'),
    localityId: uuid('locality_id'),
    layer: text('layer'),
    coverBucket: text('cover_bucket'),
    coverKey: text('cover_key'),
    coverVisibility: text('cover_visibility'),
    status: text('status').notNull().default('draft'),
    currentStage: text('current_stage'),
    stageEnteredAt: tstz('stage_entered_at'),
    visibility: text('visibility').notNull().default('public'),
    isOpen: boolean('is_open').notNull().default(true),
    changeleaderCount: smallint('changeleader_count').notNull().default(0),
    // No DB FK — missions is on-ship (R1 fix 22 May 2026)
    missionId: uuid('mission_id'),
    memberCount: integer('member_count').notNull().default(0),
    likeCount: integer('like_count').notNull().default(0),
    shareCount: integer('share_count').notNull().default(0),
    createdBy: uuid('created_by').notNull(),
    deletedAt: tstz('deleted_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxStatusLayer: index('action_circles_status_layer_idx').on(t.status, t.layer, t.localityId),
    idxStage: index('action_circles_stage_idx').on(t.currentStage),
    idxSlug: index('action_circles_slug_idx').on(t.slug),
  }),
);

export type ActionCircle = typeof actionCircles.$inferSelect;
export type NewActionCircle = typeof actionCircles.$inferInsert;

// ---------------------------------------------------------------------------
// action_circle_members
// ---------------------------------------------------------------------------
export const actionCircleMembers = pgTable(
  'action_circle_members',
  {
    circleId: uuid('circle_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    role: text('role').notNull().default('contributor'),
    joinedAt: tstz('joined_at').defaultNow().notNull(),
    leftAt: tstz('left_at'),
    invitedBy: uuid('invited_by'),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.circleId, t.profileId] }),
    idxRole: index('action_circle_members_role_idx').on(t.circleId, t.role),
  }),
);

export type ActionCircleMember = typeof actionCircleMembers.$inferSelect;
export type NewActionCircleMember = typeof actionCircleMembers.$inferInsert;

// ---------------------------------------------------------------------------
// action_circle_problems — M:N circle ↔ problem
// ---------------------------------------------------------------------------
export const actionCircleProblems = pgTable(
  'action_circle_problems',
  {
    circleId: uuid('circle_id').notNull(),
    contentId: uuid('content_id').notNull(),
    role: text('role'),
    addedBy: uuid('added_by').notNull(),
    addedAt: tstz('added_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.circleId, t.contentId] }),
  }),
);

export type ActionCircleProblem = typeof actionCircleProblems.$inferSelect;
export type NewActionCircleProblem = typeof actionCircleProblems.$inferInsert;

// ---------------------------------------------------------------------------
// subprojects
// ---------------------------------------------------------------------------
export const subprojects = pgTable(
  'subprojects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    circleId: uuid('circle_id').notNull(),
    kind: text('kind').notNull(),
    name: text('name').notNull(),
    goalMd: text('goal_md'),
    leadProfileId: uuid('lead_profile_id'),
    status: text('status').notNull().default('draft'),
    budgetPaise: bigint('budget_paise', { mode: 'number' }),
    startedAt: tstz('started_at'),
    completedAt: tstz('completed_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxCircle: index('subprojects_circle_idx').on(t.circleId),
  }),
);

export type Subproject = typeof subprojects.$inferSelect;
export type NewSubproject = typeof subprojects.$inferInsert;

// ---------------------------------------------------------------------------
// milestones
// ---------------------------------------------------------------------------
export const milestones = pgTable(
  'milestones',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    circleId: uuid('circle_id').notNull(),
    subprojectId: uuid('subproject_id'),
    title: text('title').notNull(),
    descriptionMd: text('description_md'),
    targetDate: text('target_date'),
    completedAt: tstz('completed_at'),
    evidenceContentId: uuid('evidence_content_id'),
    budgetPaise: bigint('budget_paise', { mode: 'number' }),
    status: text('status').notNull().default('pending'),
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxCircle: index('milestones_circle_idx').on(t.circleId),
  }),
);

export type Milestone = typeof milestones.$inferSelect;
export type NewMilestone = typeof milestones.$inferInsert;

// ---------------------------------------------------------------------------
// tasks
// ---------------------------------------------------------------------------
export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    circleId: uuid('circle_id').notNull(),
    subprojectId: uuid('subproject_id'),
    milestoneId: uuid('milestone_id'),
    title: text('title').notNull(),
    kind: text('kind').notNull().default('other'),
    assigneeProfileId: uuid('assignee_profile_id'),
    budgetPaise: bigint('budget_paise', { mode: 'number' }),
    status: text('status').notNull().default('open'),
    dueOn: text('due_on'),
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxCircle: index('tasks_circle_idx').on(t.circleId),
    idxAssignee: index('tasks_assignee_idx').on(t.assigneeProfileId),
  }),
);

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;

// ---------------------------------------------------------------------------
// circle_obstacles
// ---------------------------------------------------------------------------
export const circleObstacles = pgTable(
  'circle_obstacles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    circleId: uuid('circle_id').notNull(),
    category: text('category').notNull().default('other'),
    description: text('description'),
    reportedBy: uuid('reported_by').notNull(),
    reportedAt: tstz('reported_at').defaultNow().notNull(),
    resolvedAt: tstz('resolved_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxCircle: index('circle_obstacles_circle_idx').on(t.circleId),
  }),
);

export type CircleObstacle = typeof circleObstacles.$inferSelect;
export type NewCircleObstacle = typeof circleObstacles.$inferInsert;

// ---------------------------------------------------------------------------
// impact_metrics — polymorphic KPIs
// ---------------------------------------------------------------------------
export const impactMetrics = pgTable(
  'impact_metrics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    metricName: text('metric_name').notNull(),
    value: numeric('value', { precision: 14, scale: 4 }).notNull(),
    unit: text('unit'),
    sdgTargetId: uuid('sdg_target_id'),
    verifierId: uuid('verifier_id'),
    recordedAt: tstz('recorded_at').defaultNow().notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxEntity: index('impact_metrics_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type ImpactMetric = typeof impactMetrics.$inferSelect;
export type NewImpactMetric = typeof impactMetrics.$inferInsert;

// ---------------------------------------------------------------------------
// stage_transitions — append-only north-star stage log
// ---------------------------------------------------------------------------
export const stageTransitions = pgTable(
  'stage_transitions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    fromStage: text('from_stage'),
    toStage: text('to_stage').notNull(),
    occurredAt: tstz('occurred_at').defaultNow().notNull(),
    actorId: uuid('actor_id'),
    reason: text('reason'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    // Append-only — no updated_at
  },
  (t) => ({
    idxEntityOccurred: index('stage_transitions_entity_occurred_idx').on(
      t.entityType,
      t.entityId,
      t.occurredAt,
    ),
  }),
);

export type StageTransition = typeof stageTransitions.$inferSelect;
export type NewStageTransition = typeof stageTransitions.$inferInsert;
