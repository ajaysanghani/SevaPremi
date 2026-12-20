import type { MissionFormValues } from '@sevapremi/validators';

/** A readable message for WhatsApp or email, used when the form cannot be saved online. */
export function composeMissionMessage(v: MissionFormValues): string {
  const rows: [string, string | null | undefined][] = [
    ['Name', v.fullName],
    ['City', [v.city, v.state].filter(Boolean).join(', ')],
    ['Initiative', v.initiativeName],
    ['Kind', v.category],
    ['Mission', v.missionSentence],
    ['Problem', v.problem],
    ['Who benefits', v.beneficiaries],
    ['Stage', v.stage],
    ['Looking for', v.support?.join(', ')],
    ['Next 90 days', v.ninetyDayGoal],
    ['Biggest challenge', v.challenge],
  ];
  return [
    'Namaste! I would like to share my mission with SevaPremi.',
    ...rows
      .map(([label, value]) => [label, value?.trim()] as const)
      .filter(([, value]) => value)
      .map(([label, value]) => `${label}: ${(value as string).slice(0, 300)}`),
  ].join('\n');
}
