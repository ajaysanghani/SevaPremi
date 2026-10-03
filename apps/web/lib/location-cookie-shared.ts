import { z } from 'zod';

export const LOCATION_COOKIE = 'sp_loc';

export const selectedLocationSchema = z.object({
  label: z.string().min(1).max(120),
  kind: z.string().min(1).max(40),
  breadcrumb: z.string().max(240).optional(),
  lat: z.number().gte(-90).lte(90),
  lng: z.number().gte(-180).lte(180),
  source: z.enum(['preset', 'geolocation', 'map_click']),
});

export type SelectedLocation = z.infer<typeof selectedLocationSchema>;
