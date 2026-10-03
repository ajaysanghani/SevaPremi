/**
 * v2 Validators · Cluster 9 · Local Circles
 */
import { z } from 'zod';

export const LocalCircleMemberRoleEnum = z.enum(['organiser', 'member']);
export type LocalCircleMemberRole = z.infer<typeof LocalCircleMemberRoleEnum>;

export const MeetupStatusEnum = z.enum(['scheduled', 'cancelled', 'completed']);
export type MeetupStatus = z.infer<typeof MeetupStatusEnum>;

export const RsvpStatusEnum = z.enum(['attending', 'maybe', 'declined']);
export type RsvpStatus = z.infer<typeof RsvpStatusEnum>;

export const LocalCircleInsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(200),
  name: z.string().min(1).max(300),
  descriptionMd: z.string().optional(),
  localityId: z.string().uuid(),
  meetingPlaceId: z.string().uuid().optional(),
  coverBucket: z.string().optional(),
  coverKey: z.string().optional(),
  coverVisibility: z.enum(['public', 'private', 'pii']).optional(),
  membershipFeeYearly: z.number().int().min(0).default(365),
  isActive: z.boolean().default(true),
  createdBy: z.string().uuid(),
});
export type LocalCircleInsert = z.infer<typeof LocalCircleInsertSchema>;

export const LocalCircleSelectSchema = LocalCircleInsertSchema.extend({
  id: z.string().uuid(),
  memberCount: z.number().int().default(0),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type LocalCircleSelect = z.infer<typeof LocalCircleSelectSchema>;

export const LocalCircleMemberInsertSchema = z.object({
  circleId: z.string().uuid(),
  profileId: z.string().uuid(),
  role: LocalCircleMemberRoleEnum.default('member'),
  membershipYear: z.number().int().min(2020).max(2099),
  paidAt: z.date().optional(),
  razorpayPaymentId: z.string().optional(),
});
export type LocalCircleMemberInsert = z.infer<typeof LocalCircleMemberInsertSchema>;

export const LocalCircleMeetupInsertSchema = z.object({
  id: z.string().uuid().optional(),
  circleId: z.string().uuid(),
  title: z.string().min(1).max(300),
  descriptionMd: z.string().optional(),
  meetingPlaceId: z.string().uuid().optional(),
  scheduledAt: z.date(),
  durationMinutes: z.number().int().min(15).default(60),
  agenda: z.string().optional(),
  status: MeetupStatusEnum.default('scheduled'),
  createdBy: z.string().uuid(),
});
export type LocalCircleMeetupInsert = z.infer<typeof LocalCircleMeetupInsertSchema>;

export const LocalCircleMeetupRsvpInsertSchema = z.object({
  meetupId: z.string().uuid(),
  profileId: z.string().uuid(),
  status: RsvpStatusEnum.default('attending'),
});
export type LocalCircleMeetupRsvpInsert = z.infer<typeof LocalCircleMeetupRsvpInsertSchema>;

export const MeetingPlaceInsertSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(300),
  address: z.string().max(500).optional(),
  localityId: z.string().uuid().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  capacity: z.number().int().min(1).optional(),
  amenities: z.array(z.string()).default([]),
  addedBy: z.string().uuid(),
});
export type MeetingPlaceInsert = z.infer<typeof MeetingPlaceInsertSchema>;

export const MeetingPlaceSelectSchema = MeetingPlaceInsertSchema.extend({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export type MeetingPlaceSelect = z.infer<typeof MeetingPlaceSelectSchema>;
