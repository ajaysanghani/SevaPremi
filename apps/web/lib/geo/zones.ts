export const ZONE_KEYS = ['north', 'south', 'east', 'west', 'central', 'northeast'] as const;
export type ZoneKey = (typeof ZONE_KEYS)[number];

export const STATES_BY_ZONE: Readonly<Record<ZoneKey, readonly string[]>> = {
  north: [
    'Delhi',
    'Haryana',
    'Punjab',
    'Himachal Pradesh',
    'Uttarakhand',
    'Uttar Pradesh',
    'Jammu and Kashmir',
    'Ladakh',
    'Chandigarh',
  ],
  south: [
    'Tamil Nadu',
    'Karnataka',
    'Andhra Pradesh',
    'Telangana',
    'Kerala',
    'Puducherry',
    'Lakshadweep',
  ],
  east: ['Bihar', 'Jharkhand', 'Odisha', 'West Bengal', 'Sikkim', 'Andaman and Nicobar Islands'],
  west: ['Gujarat', 'Maharashtra', 'Goa', 'Rajasthan', 'Dadra and Nagar Haveli and Daman and Diu'],
  central: ['Madhya Pradesh', 'Chhattisgarh'],
  northeast: [
    'Assam',
    'Meghalaya',
    'Nagaland',
    'Manipur',
    'Mizoram',
    'Tripura',
    'Arunachal Pradesh',
  ],
};

export function zoneForState(stateName: string): ZoneKey | null {
  for (const [zone, states] of Object.entries(STATES_BY_ZONE) as Array<
    [ZoneKey, readonly string[]]
  >) {
    if (states.includes(stateName)) return zone;
  }
  return null;
}

export function statesInZone(zone: ZoneKey): readonly string[] {
  return STATES_BY_ZONE[zone];
}
