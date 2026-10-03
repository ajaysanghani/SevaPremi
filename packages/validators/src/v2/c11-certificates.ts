/**
 * v2 Validators · Cluster 11 · Certificates
 */
import { z } from 'zod';

export const CertificateKindEnum = z.enum([
  'saathi_completion',
  'training_completion',
  'mission_contribution',
  'domain_expert',
  'sevaleader',
  'volunteer',
  'other',
]);

const PdfVisibilityEnum = z.enum(['public', 'owner_only', 'org_only']);

export const InsertCertificateSchema = z.object({
  kind: CertificateKindEnum,
  subjectType: z.string().min(1).max(64).default('profile'),
  subjectId: z.string().uuid(),
  sourceType: z.string().min(1).max(64).optional(),
  sourceId: z.string().uuid().optional(),
  serial: z.string().min(1).max(128),
  pdfBucket: z.string().max(128).optional(),
  pdfKey: z.string().max(512).optional(),
  pdfVisibility: PdfVisibilityEnum.optional(),
  pdfSha256: z.string().length(64).optional(),
  verifyCode: z.string().min(8).max(64),
  issuedAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
});

export type InsertCertificate = z.infer<typeof InsertCertificateSchema>;
