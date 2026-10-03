import type { LucideIcon } from 'lucide-react';
import {
  Apple,
  Building2,
  GraduationCap,
  Hash,
  HeartPulse,
  Landmark,
  Leaf,
  MapPin,
  ShieldAlert,
  Users,
  Wind,
} from 'lucide-react';

export type TagCategory =
  | 'environment'
  | 'food'
  | 'health'
  | 'education'
  | 'safety'
  | 'infra'
  | 'governance'
  | 'people'
  | 'area'
  | 'other';

const ICON_BY_CATEGORY: Readonly<Record<TagCategory, LucideIcon>> = {
  environment: Leaf,
  food: Apple,
  health: HeartPulse,
  education: GraduationCap,
  safety: ShieldAlert,
  infra: Building2,
  governance: Landmark,
  people: Users,
  area: MapPin,
  other: Hash,
};

export function iconForCategory(category: string | null | undefined): LucideIcon {
  if (!category) return Hash;
  if (category in ICON_BY_CATEGORY) return ICON_BY_CATEGORY[category as TagCategory];
  return Hash;
}

export const SLUG_ICON_OVERRIDES: Readonly<Record<string, LucideIcon>> = {
  air: Wind,
};

export function iconForTag(slug: string, category: string | null | undefined): LucideIcon {
  return SLUG_ICON_OVERRIDES[slug] ?? iconForCategory(category);
}

export const ALL_CATEGORIES: readonly TagCategory[] = [
  'environment',
  'food',
  'health',
  'education',
  'safety',
  'infra',
  'governance',
  'people',
  'area',
  'other',
];
