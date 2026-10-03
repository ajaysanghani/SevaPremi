import { z } from 'zod';

export const localityType = z.enum(['state', 'district', 'taluka', 'ward', 'pincode', 'city']);

export type LocalityType = z.infer<typeof localityType>;
