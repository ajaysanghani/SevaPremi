import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  FileText,
  HandCoins,
  HeartHandshake,
  Lightbulb,
  Megaphone,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import type { PersonaKey } from '@sevapremi/validators';

export type CategoryOption = { id: string; label: string; icon: string | null };
export type LocalityOption = { id: string; label: string; region: string };
export type TagOption = { id: string; label: string };

// Intent picker — friendly "how do you want to help?" cards mapped to personas.
// `persona: null` is the "just exploring" escape hatch (base `sevapremi` only).
export type IntentOption = {
  key: string;
  persona: PersonaKey | null;
  title: string;
  blurb: string;
  icon: LucideIcon;
};

export const INTENT_OPTIONS: IntentOption[] = [
  {
    key: 'lead',
    persona: 'leader',
    title: 'Solve & lead local problems',
    blurb: 'Start or steward missions where you live.',
    icon: HeartHandshake,
  },
  {
    key: 'expert',
    persona: 'expert',
    title: 'Lend my skills & expertise',
    blurb: 'Advise, verify solutions, and mentor others.',
    icon: Sparkles,
  },
  {
    key: 'donor',
    persona: 'donor',
    title: 'Fund causes & donate',
    blurb: 'Back missions and stakeholders you trust.',
    icon: HandCoins,
  },
  {
    key: 'connector',
    persona: 'connector',
    title: 'Rally & mobilise neighbours',
    blurb: 'Bring people together and grow circles.',
    icon: Users,
  },
  {
    key: 'influencer',
    persona: 'influencer',
    title: 'Spread the word',
    blurb: 'Amplify the problems and stories that matter.',
    icon: Megaphone,
  },
  {
    key: 'innovator',
    persona: 'innovator',
    title: 'Design & build solutions',
    blurb: 'Turn ideas into reusable templates.',
    icon: Lightbulb,
  },
  {
    key: 'explore',
    persona: null,
    title: 'Just exploring for now',
    blurb: 'Look around — choose a role whenever you like.',
    icon: Compass,
  },
];

export const TOUR_SLIDES = [
  { key: 'problem', icon: AlertTriangle },
  { key: 'idea', icon: Lightbulb },
  { key: 'template', icon: FileText },
  { key: 'mission', icon: Target },
  { key: 'story', icon: BookOpen },
] as const;

export const TOTAL_STEPS = 5;

export const STEP_WIDTH: Record<number, string> = {
  1: 'w-1/5',
  2: 'w-2/5',
  3: 'w-3/5',
  4: 'w-4/5',
  5: 'w-full',
};
