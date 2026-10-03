import {
  BookOpen,
  Clapperboard,
  Utensils,
  Car,
  Package,
  Dices,
  Mic,
  Map,
  Flower2,
  PersonStanding,
  Sparkles,
  HeartHandshake,
  Box,
  Dumbbell,
  Salad,
  Music,
  Users,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  'book-open': BookOpen,
  clapperboard: Clapperboard,
  utensils: Utensils,
  car: Car,
  package: Package,
  dices: Dices,
  mic: Mic,
  map: Map,
  'flower-2': Flower2,
  'person-standing': PersonStanding,
  sparkles: Sparkles,
  'heart-handshake': HeartHandshake,
  box: Box,
  dumbbell: Dumbbell,
  salad: Salad,
  music: Music,
};

/** Resolve a seeded icon slug to a lucide component, falling back to Users. */
export function formatIcon(slug: string | null | undefined): LucideIcon {
  return (slug && ICONS[slug]) || Users;
}
