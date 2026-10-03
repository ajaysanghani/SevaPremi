import type { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { ChevronDown, MapPin, Sparkles } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { AddLocalitySection } from './_components/AddLocalitySection';

export const personas = PERSONA_KEYS;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'localities' });
  const canonical = `/${locale}/localities`;
  return {
    title: t('meta.title'),
    description: t('meta.description'),
    alternates: {
      canonical,
      languages: { 'en-IN': '/en/localities' },
    },
    openGraph: {
      title: t('meta.title'),
      description: t('meta.description'),
      url: canonical,
      type: 'website',
      locale,
    },
  };
}

// Pilot states have at least one Saathi/cohort activity in flight. Others
// are listed for completeness so visitors recognise their state and can
// register interest. Districts inside pilot states are illustrative — the
// data model in P2.2 will replace this hardcoded catalog.
//
// Wards and districts that map to a curated locality slug below render as
// links to /[locale]/localities/<slug>. Long-tail entries stay as plain
// text until P2.2 widens the catalog.
const WARD_TO_SLUG: Readonly<Record<string, string>> = {
  Dharamshala: 'dharamshala',
  'McLeod Ganj': 'mcleod-ganj',
  Bir: 'bir',
  'Auroville (intl. township)': 'auroville',
  'Tiruvannamalai town': 'tiruvannamalai',
  'Patdi Block': 'patdi-block',
  'Guwahati city': 'guwahati',
  Shillong: 'shillong',
};
const DISTRICT_TO_SLUG: Readonly<Record<string, string>> = {
  'Bengaluru Urban': 'bengaluru-urban',
  Pune: 'pune',
  'Mumbai Suburban': 'mumbai-suburban',
};

type District = {
  name: string;
  wards?: string[];
  active?: boolean;
};
type State = {
  name: string;
  region: 'north' | 'south' | 'east' | 'west' | 'central' | 'northeast';
  pilot: boolean;
  districts?: District[];
};

const STATES: State[] = [
  // North
  { name: 'Delhi', region: 'north', pilot: false },
  { name: 'Haryana', region: 'north', pilot: false },
  { name: 'Punjab', region: 'north', pilot: false },
  {
    name: 'Himachal Pradesh',
    region: 'north',
    pilot: true,
    districts: [
      {
        name: 'Kangra',
        active: true,
        wards: ['Dharamshala', 'McLeod Ganj', 'Bir', 'Bhagsu', 'Naddi'],
      },
      { name: 'Kullu', active: false, wards: ['Manali', 'Kullu town'] },
      { name: 'Mandi', active: false },
      { name: 'Shimla', active: false },
    ],
  },
  { name: 'Uttarakhand', region: 'north', pilot: false },
  { name: 'Uttar Pradesh', region: 'north', pilot: false },
  { name: 'Jammu and Kashmir', region: 'north', pilot: false },
  { name: 'Ladakh', region: 'north', pilot: false },
  { name: 'Chandigarh', region: 'north', pilot: false },

  // South
  {
    name: 'Tamil Nadu',
    region: 'south',
    pilot: true,
    districts: [
      {
        name: 'Viluppuram',
        active: true,
        wards: ['Auroville (intl. township)', 'Kuilapalayam', 'Edayanchavadi'],
      },
      { name: 'Tiruvannamalai', active: true, wards: ['Tiruvannamalai town', 'Polur'] },
      { name: 'Chennai', active: false },
      { name: 'Coimbatore', active: false },
      { name: 'Madurai', active: false },
    ],
  },
  {
    name: 'Karnataka',
    region: 'south',
    pilot: true,
    districts: [
      {
        name: 'Bengaluru Urban',
        active: true,
        wards: ['Indiranagar', 'Koramangala', 'Jayanagar', 'HSR Layout'],
      },
      { name: 'Mysuru', active: false },
      { name: 'Mangaluru', active: false },
    ],
  },
  { name: 'Andhra Pradesh', region: 'south', pilot: false },
  { name: 'Telangana', region: 'south', pilot: false },
  { name: 'Kerala', region: 'south', pilot: false },
  { name: 'Puducherry', region: 'south', pilot: false },
  { name: 'Lakshadweep', region: 'south', pilot: false },

  // West
  {
    name: 'Gujarat',
    region: 'west',
    pilot: true,
    districts: [
      {
        name: 'Surendranagar',
        active: true,
        wards: ['Patdi Block', 'Dasada', 'Dhrangadhra'],
      },
      { name: 'Ahmedabad', active: false },
      { name: 'Surat', active: false },
    ],
  },
  {
    name: 'Maharashtra',
    region: 'west',
    pilot: true,
    districts: [
      {
        name: 'Mumbai Suburban',
        active: true,
        wards: ['Bandra', 'Andheri', 'Powai'],
      },
      {
        name: 'Pune',
        active: true,
        wards: ['Koregaon Park', 'Aundh', 'Hadapsar'],
      },
      { name: 'Nagpur', active: false },
      { name: 'Nashik', active: false },
    ],
  },
  { name: 'Goa', region: 'west', pilot: false },
  { name: 'Rajasthan', region: 'west', pilot: false },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', region: 'west', pilot: false },

  // Central
  { name: 'Madhya Pradesh', region: 'central', pilot: false },
  { name: 'Chhattisgarh', region: 'central', pilot: false },

  // East
  { name: 'Bihar', region: 'east', pilot: false },
  { name: 'Jharkhand', region: 'east', pilot: false },
  { name: 'Odisha', region: 'east', pilot: false },
  { name: 'West Bengal', region: 'east', pilot: false },
  { name: 'Sikkim', region: 'east', pilot: false },
  { name: 'Andaman and Nicobar Islands', region: 'east', pilot: false },

  // Northeast
  {
    name: 'Assam',
    region: 'northeast',
    pilot: true,
    districts: [
      {
        name: 'Kamrup Metropolitan',
        active: true,
        wards: ['Guwahati city', 'Dispur', 'Six Mile'],
      },
      { name: 'Dibrugarh', active: false },
    ],
  },
  {
    name: 'Meghalaya',
    region: 'northeast',
    pilot: true,
    districts: [{ name: 'East Khasi Hills', active: true, wards: ['Shillong'] }],
  },
  {
    name: 'Nagaland',
    region: 'northeast',
    pilot: true,
    districts: [{ name: 'Kohima', active: true, wards: ['Kohima town'] }],
  },
  { name: 'Manipur', region: 'northeast', pilot: false },
  { name: 'Mizoram', region: 'northeast', pilot: false },
  { name: 'Tripura', region: 'northeast', pilot: false },
  { name: 'Arunachal Pradesh', region: 'northeast', pilot: false },
];

const REGIONS: { id: State['region']; key: string }[] = [
  { id: 'north', key: 'north' },
  { id: 'south', key: 'south' },
  { id: 'west', key: 'west' },
  { id: 'central', key: 'central' },
  { id: 'east', key: 'east' },
  { id: 'northeast', key: 'northeast' },
];

export default async function LocalitiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'localities' });

  const pilotCount = STATES.filter((s) => s.pilot).length;

  return (
    <div className="bg-white text-gray-900">
      <section className="border-b border-gray-100 bg-gradient-to-b from-emerald-50/40 to-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="mb-3 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-900">
            {t('eyebrow')}
          </p>
          <h1 className="mb-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {t('title')}
          </h1>
          <p className="mb-2 max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
            {t('lead')}
          </p>
          <p className="text-sm text-gray-500">
            {t('counts', { states: STATES.length, pilots: pilotCount })}
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
          {REGIONS.map((region) => {
            const states = STATES.filter((s) => s.region === region.id);
            return (
              <div key={region.id}>
                <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">
                  {t(`regions.${region.key}`)}
                </h2>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {states.map((state) => (
                    <li key={state.name}>
                      <details className="group rounded-lg border border-gray-100 bg-white open:border-emerald-200 open:shadow-sm">
                        <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400">
                          <span className="flex items-center gap-2">
                            <MapPin
                              className={
                                state.pilot ? 'h-4 w-4 text-emerald-600' : 'h-4 w-4 text-gray-300'
                              }
                              aria-hidden="true"
                            />
                            <span className="font-medium text-gray-900">{state.name}</span>
                            {state.pilot && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                                {t('pilotPill')}
                              </span>
                            )}
                          </span>
                          <ChevronDown
                            className="h-4 w-4 flex-shrink-0 text-gray-400 transition-transform group-open:rotate-180"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="border-t border-gray-100 px-4 py-3">
                          {state.districts && state.districts.length > 0 ? (
                            <ul className="space-y-1.5">
                              {state.districts.map((district) => (
                                <li key={district.name}>
                                  <details className="group/d">
                                    <summary className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400">
                                      <span className="flex items-center gap-2">
                                        {DISTRICT_TO_SLUG[district.name] ? (
                                          <Link
                                            href={`/localities/${DISTRICT_TO_SLUG[district.name]}`}
                                            className="text-emerald-700 underline-offset-2 hover:underline"
                                          >
                                            {district.name}
                                          </Link>
                                        ) : (
                                          <span className="text-gray-700">{district.name}</span>
                                        )}
                                        {district.active && (
                                          <Sparkles
                                            className="h-3 w-3 text-emerald-600"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </span>
                                      <ChevronDown
                                        className="h-3 w-3 flex-shrink-0 text-gray-400 transition-transform group-open/d:rotate-180"
                                        aria-hidden="true"
                                      />
                                    </summary>
                                    {district.wards && district.wards.length > 0 ? (
                                      <ul className="ml-4 mt-1 space-y-0.5 border-l border-gray-100 pl-3 text-xs text-gray-600">
                                        {district.wards.map((ward) => {
                                          const wardSlug = WARD_TO_SLUG[ward];
                                          return (
                                            <li key={ward} className="py-1">
                                              {wardSlug ? (
                                                <Link
                                                  href={`/localities/${wardSlug}`}
                                                  className="text-emerald-700 underline-offset-2 hover:underline"
                                                >
                                                  • {ward}
                                                </Link>
                                              ) : (
                                                <>• {ward}</>
                                              )}
                                            </li>
                                          );
                                        })}
                                      </ul>
                                    ) : (
                                      <p className="ml-4 mt-1 border-l border-gray-100 pl-3 text-xs italic text-gray-500">
                                        {t('wardsComingSoon')}
                                      </p>
                                    )}
                                  </details>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-gray-500">{t('districtsComingSoon')}</p>
                          )}
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-gray-100 bg-gray-50">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6 lg:px-8">
          <h2 className="mb-3 text-xl font-bold tracking-tight">{t('cta.title')}</h2>
          <p className="mb-6 text-gray-600">{t('cta.body')}</p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <AddLocalitySection />
            <Link
              href="/be-a-sevapremi-saathi"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              {t('cta.button')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
