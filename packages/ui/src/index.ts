// Shared presentational components — no data fetching, no Supabase calls.

export { HelpAnchor, HelpProvider } from './help-anchor';
export { ReactionBar } from './reaction-bar';
export type {
  ReactionBarProps,
  ReactionBarLabels,
  ReactionKind,
  ReactionState,
} from './reaction-bar';

export { EntityMiniCard } from './entity-mini-card';
export type {
  EntityMiniCardProps,
  ProblemCardData,
  CircleCardData,
  MissionCardData,
  EventCardData,
  OrgCardData,
  MemberCardData,
  BlueprintCardData,
} from './entity-mini-card';

export { HubSectionHeader } from './hub-section-header';
export type { HubSectionHeaderProps } from './hub-section-header';

export { EmptyStateCoach } from './empty-state-coach';
export type { EmptyStateCoachProps } from './empty-state-coach';

export { ShareBar } from './share-bar';
export type { ShareBarProps } from './share-bar';

export { StickyActionBar } from './sticky-action-bar';
export type { StickyActionBarProps } from './sticky-action-bar';

export { VisibilityToggle } from './visibility-toggle';
export type { VisibilityToggleProps } from './visibility-toggle';

export { ProfileStrengthMeter } from './profile-strength-meter';
export type { ProfileStrengthMeterProps } from './profile-strength-meter';

export { SectionRail } from './section-rail';
export type { SectionRailProps, SectionRailItem, SectionRailItemState } from './section-rail';

// ── Design system v1 (P3.6) ───────────────────────────────────────────
export { cn } from './lib/cn';
export { Button, buttonVariants } from './button';
export type { ButtonProps, ButtonVariantProps } from './button';
export { Card, CardMedia, cardVariants } from './card';
export type { CardProps } from './card';
export { Chip, chipVariants, CATEGORY_CHIP_TONES, toCategoryChipTone } from './chip';
export type { ChipProps, CategoryChipTone } from './chip';
export { SectionHeader } from './section-header';
export type { SectionHeaderProps } from './section-header';
export { Rail } from './rail';
export type { RailProps } from './rail';
export { Stepper } from './stepper';
export type { StepperProps, StepperStep, StepState } from './stepper';
