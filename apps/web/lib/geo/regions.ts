export type MetroRegion = {
  slug: string;
  name: string;
  states: readonly string[];
  anchor_cities: readonly string[];
};

export const METRO_REGIONS: readonly MetroRegion[] = [
  {
    slug: 'ncr',
    name: 'National Capital Region',
    states: ['Delhi', 'Haryana', 'Uttar Pradesh', 'Rajasthan'],
    anchor_cities: ['Delhi', 'Gurugram', 'Noida', 'Ghaziabad', 'Faridabad'],
  },
  {
    slug: 'mmr',
    name: 'Mumbai Metropolitan Region',
    states: ['Maharashtra'],
    anchor_cities: ['Mumbai', 'Thane', 'Navi Mumbai', 'Kalyan-Dombivli'],
  },
  {
    slug: 'bmr',
    name: 'Bengaluru Metropolitan Region',
    states: ['Karnataka'],
    anchor_cities: ['Bengaluru'],
  },
  {
    slug: 'cmr',
    name: 'Chennai Metropolitan Region',
    states: ['Tamil Nadu'],
    anchor_cities: ['Chennai'],
  },
  {
    slug: 'hmr',
    name: 'Hyderabad Metropolitan Region',
    states: ['Telangana'],
    anchor_cities: ['Hyderabad', 'Secunderabad'],
  },
  {
    slug: 'kmr',
    name: 'Kolkata Metropolitan Region',
    states: ['West Bengal'],
    anchor_cities: ['Kolkata', 'Howrah'],
  },
  {
    slug: 'pmr',
    name: 'Pune Metropolitan Region',
    states: ['Maharashtra'],
    anchor_cities: ['Pune', 'Pimpri-Chinchwad'],
  },
  {
    slug: 'amr',
    name: 'Ahmedabad Metropolitan Region',
    states: ['Gujarat'],
    anchor_cities: ['Ahmedabad', 'Gandhinagar'],
  },
];

export function regionForCity(cityName: string): MetroRegion | null {
  const lower = cityName.trim().toLowerCase();
  for (const region of METRO_REGIONS) {
    if (region.anchor_cities.some((c) => c.toLowerCase() === lower)) return region;
  }
  return null;
}

export function regionBySlug(slug: string): MetroRegion | null {
  return METRO_REGIONS.find((r) => r.slug === slug) ?? null;
}
