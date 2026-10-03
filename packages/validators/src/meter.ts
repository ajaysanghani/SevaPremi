/**
 * Validators · Page metering ("stop scrolling, start solving")
 *
 * Canonical tier + page-class vocabulary and the Zod shapes for the
 * `public.meter.*` settings stored in `app_settings`. Shared client/server:
 *   - middleware / lib/meter read these to classify + enforce,
 *   - the /admin/settings form validates against UpdateMeterSettingsSchema,
 *   - the server action upserts the parsed value into app_settings.
 *
 * Launch defaults (plan §5.1) ship in the migration seed with the kill-switch
 * OFF; this file only describes the *shape*, never the live value.
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

export const METER_TIERS = ['guest', 'registered', 'paid'] as const;
export type MeterTier = (typeof METER_TIERS)[number];

export const METER_PAGE_CLASSES = [
  'hub',
  'profile',
  'content',
  'action',
  'event',
  'directory',
] as const;
export type MeterPageClass = (typeof METER_PAGE_CLASSES)[number];

// ---------------------------------------------------------------------------
// Settings shape (as stored across several public.meter.* keys)
// ---------------------------------------------------------------------------

export const MeterTierLimitSchema = z.object({
  /** Max page views per IST day across all classes. */
  daily: z.number().int().min(0).max(100_000),
  /** Max page views per single page-class per day. null = no per-class cap. */
  per_class: z.number().int().min(0).max(100_000).nullable(),
});
export type MeterTierLimit = z.infer<typeof MeterTierLimitSchema>;

export const MeterLimitsSchema = z.object({
  guest: MeterTierLimitSchema,
  registered: MeterTierLimitSchema,
  paid: MeterTierLimitSchema,
});
export type MeterLimits = z.infer<typeof MeterLimitsSchema>;

export const MeterSettingsSchema = z.object({
  enabled: z.boolean(),
  limits: MeterLimitsSchema,
  page_classes: z.array(z.enum(METER_PAGE_CLASSES)),
  exempt_paths: z.array(z.string()),
});
export type MeterSettings = z.infer<typeof MeterSettingsSchema>;

// ---------------------------------------------------------------------------
// Admin form — edits the kill-switch + the six limit numbers only.
// Exempt paths and page-class mapping stay in code (lib/meter/config.ts).
// Paid per-class is fixed to null (no per-class cap for paying members).
// ---------------------------------------------------------------------------

export const UpdateMeterSettingsSchema = z.object({
  enabled: z.boolean(),
  guest_daily: z.coerce.number().int().min(0).max(100_000),
  guest_per_class: z.coerce.number().int().min(0).max(100_000),
  registered_daily: z.coerce.number().int().min(0).max(100_000),
  registered_per_class: z.coerce.number().int().min(0).max(100_000),
  paid_daily: z.coerce.number().int().min(0).max(100_000),
});
export type UpdateMeterSettings = z.infer<typeof UpdateMeterSettingsSchema>;

/** Fold the flat admin form back into the nested limits shape. */
export function meterLimitsFromForm(form: UpdateMeterSettings): MeterLimits {
  return {
    guest: { daily: form.guest_daily, per_class: form.guest_per_class },
    registered: { daily: form.registered_daily, per_class: form.registered_per_class },
    paid: { daily: form.paid_daily, per_class: null },
  };
}
