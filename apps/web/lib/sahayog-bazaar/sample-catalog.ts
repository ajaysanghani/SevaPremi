// Sample Sahayog Bazaar catalog — illustrative content rendered on the
// /sahayog-bazaar route until real sellers onboard. Editorial
// data only; no DB row, no checkout, no cart. Mirrors the shape of the
// SevaYatra taxonomy so when the real marketplace ships, this module
// can be replaced with a Drizzle query without touching the page.

export type SahayogBazaarProduct = {
  slug: string;
  label_en: string;
  blurb_en: string;
  /** Indicative price band — kept as a string so we can show "₹40/kg",
   *  "₹350 onwards", "Donation-based" without splitting columns. */
  price_band: string;
  /** Where the maker / seller is rooted. Helps reinforce "buy local". */
  origin: string;
};

export type SahayogBazaarCategory = {
  slug: string;
  label_en: string;
  blurb_en: string;
  /** Tailwind tint pair used by the card — same vocabulary as the
   *  SevaYatra taxonomy so the two pages feel like siblings. */
  tint: string;
  products: SahayogBazaarProduct[];
};

export const SEVASHOP_CATEGORIES: SahayogBazaarCategory[] = [
  {
    slug: 'handmade-home',
    label_en: 'Handmade for the home',
    blurb_en:
      'Everyday-use household goods from small Indian makers — built to last, easy to repair, kind to the planet.',
    tint: 'bg-amber-50 text-amber-800',
    products: [
      {
        slug: 'kansa-thali',
        label_en: 'Kansa (bell-metal) thali set',
        blurb_en:
          'Hand-beaten dinner thali + four katoris from a Manipur metal-worker collective. Lifetime piece.',
        price_band: '₹2,400 set',
        origin: 'Imphal, Manipur',
      },
      {
        slug: 'jute-floor-mat',
        label_en: 'Hand-woven jute floor mat',
        blurb_en:
          'Natural jute, indigo border, no plastic backing. Made by a women’s co-operative in Sundarbans.',
        price_band: '₹1,200 (3x5 ft)',
        origin: 'South 24 Parganas, WB',
      },
      {
        slug: 'terracotta-water-jar',
        label_en: 'Terracotta water jar (matka)',
        blurb_en:
          'Naturally cools water by 6–8°C. Replaces the plastic-bottle habit in one festival season.',
        price_band: '₹650',
        origin: 'Bhuj, Gujarat',
      },
    ],
  },
  {
    slug: 'plastic-free-kitchen',
    label_en: 'Plastic-free kitchen',
    blurb_en:
      'Swap-outs for the disposable plastics your kitchen still ships in — bamboo, steel, beeswax, cloth.',
    tint: 'bg-emerald-50 text-emerald-800',
    products: [
      {
        slug: 'beeswax-wraps',
        label_en: 'Beeswax food wraps (3-pack)',
        blurb_en:
          'Replaces cling-film. Washable, reusable for a year. Pine-resin–free, cotton-base.',
        price_band: '₹450',
        origin: 'Bengaluru, KA',
      },
      {
        slug: 'steel-tiffin',
        label_en: 'Three-tier stainless-steel tiffin',
        blurb_en:
          'Classic Bombay-dabba design, soldered handle, no plastic gasket. Office or school.',
        price_band: '₹890',
        origin: 'Mumbai, MH',
      },
      {
        slug: 'coconut-coir-scrubber',
        label_en: 'Coconut coir scrubbers (12-pack)',
        blurb_en:
          'Compostable scour pads. Replace the green plastic dish-scrubber that goes into landfill.',
        price_band: '₹240',
        origin: 'Pollachi, TN',
      },
    ],
  },
  {
    slug: 'farm-direct',
    label_en: 'Farm-direct & seasonal',
    blurb_en:
      'Pulses, oils, millets and spices direct from organic farmer collectives — no middle layer, fair price to grower.',
    tint: 'bg-lime-50 text-lime-800',
    products: [
      {
        slug: 'cold-pressed-mustard',
        label_en: 'Cold-pressed mustard oil',
        blurb_en:
          'Kachi-ghani process, glass bottle, returned for refill. From a Bihari farmer FPO of 240 households.',
        price_band: '₹260/litre',
        origin: 'Muzaffarpur, BR',
      },
      {
        slug: 'ragi-millet',
        label_en: 'Stone-milled ragi (finger-millet) flour',
        blurb_en:
          'Single-origin, no blending, ground in small batches. Replaces refined wheat in the daily roti.',
        price_band: '₹90/kg',
        origin: 'Tumkur, KA',
      },
      {
        slug: 'heirloom-rice-sampler',
        label_en: 'Heirloom rice sampler (4 x 500g)',
        blurb_en:
          'Navara, Rakthashali, Burma Black and Kalanamak — keeps four endangered varieties in the field.',
        price_band: '₹780',
        origin: 'Wayanad, KL',
      },
    ],
  },
  {
    slug: 'repair-and-refill',
    label_en: 'Repair, refill, rent',
    blurb_en:
      'Services, not stuff — keep what you own working longer, refill what you use, rent what you only need once.',
    tint: 'bg-blue-50 text-blue-800',
    products: [
      {
        slug: 'appliance-repair',
        label_en: 'Doorstep appliance repair',
        blurb_en:
          'Mixer, fan, geyser, iron — visiting fixer, transparent diagnostic fee, parts at cost.',
        price_band: '₹150 diagnostic + parts',
        origin: 'Pilot: BLR, PUN, MUM',
      },
      {
        slug: 'detergent-refill',
        label_en: 'Detergent / dishwash refill station',
        blurb_en:
          'Bring your bottle, fill from bulk. Plant-derived surfactants. Pilot inside 12 RWAs.',
        price_band: '₹40/100ml refill',
        origin: 'Pune, MH',
      },
      {
        slug: 'event-rental-bundle',
        label_en: 'Event rental bundle (steel plates + tumblers)',
        blurb_en:
          '100 steel plates + tumblers + utensils, delivered + collected + washed. Replaces single-use thermocol.',
        price_band: '₹950/event of 100',
        origin: 'Auroville, TN',
      },
    ],
  },
];

export function productCount(): number {
  return SEVASHOP_CATEGORIES.reduce((sum, c) => sum + c.products.length, 0);
}
