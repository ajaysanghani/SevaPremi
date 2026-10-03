import type { StakeholderRole } from '@sevapremi/validators';

const PALETTE: Record<StakeholderRole | 'other', string> = {
  ngo: 'linear-gradient(135deg, #059669, #047857)',
  govt_body: 'linear-gradient(135deg, #4f46e5, #3730a3)',
  rwa: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
  individual: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
  media: 'linear-gradient(135deg, #d97706, #b45309)',
  corporate: 'linear-gradient(135deg, #475569, #334155)',
  family: 'linear-gradient(135deg, #e11d48, #be123c)',
  school: 'linear-gradient(135deg, #db2777, #be185d)',
  other: 'linear-gradient(135deg, #6b7280, #4b5563)',
};

export function rolePalette(role: string): string {
  return PALETTE[role as StakeholderRole] ?? PALETTE.other;
}

export function firstLetter(name: string): string {
  return (name.trim()[0] ?? '?').toUpperCase();
}
