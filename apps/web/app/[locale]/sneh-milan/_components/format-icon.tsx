import {
  BookOpen,
  Clapperboard,
  Utensils,
  Car,
  Package,
  Dices,
  Mic,
  Map,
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
};

export function FormatIcon({ name, className }: { name: string; className?: string }) {
  const Cmp = ICONS[name] ?? Users;
  return <Cmp className={className} aria-hidden="true" />;
}
