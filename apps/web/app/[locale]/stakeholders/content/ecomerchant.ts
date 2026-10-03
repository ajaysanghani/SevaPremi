import type { StakeholderPage } from './_schema';

const ecomerchant = {
  slug: 'ecomerchant',
  personas: ['innovator'],
  eyebrow: 'For Eco-Merchants & Green Producers',
  icon: 'Sprout',
  accent: 'success',
  headline: {
    pre: 'Put your eco-friendly goods on a ',
    accent: 'shelf near every buyer',
    post: '.',
  },
  lede: 'Deposit your sustainable products at a Local SevaKendra and let Sahayog Bazaar handle the storefront, orders, delivery and settlement — you focus on making, we handle the selling.',
  seo: {
    title: 'SevaPremi for Eco-Merchants — sell sustainable goods on Sahayog Bazaar',
    description:
      'Artisans, SHGs, organic farmers and green producers stock eco-friendly goods at a Local SevaKendra; Sahayog Bazaar runs the storefront, fulfilment and delivery, and settles you on a transparent weekly cycle.',
  },
  problem: {
    title: 'You make sustainable goods. Reaching local buyers is the hard part.',
    body: 'Big online marketplaces bury small green producers, take a deep cut, and leave you to pack, ship and handle returns yourself. The trusted local channel that values your work is missing.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Apply to sell',
        body: 'Tell us about your products and where you make them — a few simple steps.',
        icon: 'ClipboardCheck',
      },
      {
        title: 'Get verified',
        body: 'Quick KYC and an eco-credentials check earns your goods the authentic-circular badge.',
        icon: 'ShieldCheck',
      },
      {
        title: 'Choose your terms',
        body: 'Consignment (paid as it sells) or wholesale (paid on delivery) — set per agreement.',
        icon: 'FileCheck2',
      },
      {
        title: 'Deposit stock at a Kendra',
        body: 'Drop your goods at a Local SevaKendra run by a SevaSaathi Lead; every unit is tracked.',
        icon: 'Store',
      },
      {
        title: 'Earn & get settled',
        body: 'Watch sales and stock live, and get paid on a clear, transparent weekly cycle.',
        icon: 'Wallet',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'A verified local shelf',
        body: 'Reach members and neighbours who care where their goods come from.',
        icon: 'Users',
      },
      {
        title: 'Fulfilment handled for you',
        body: 'Kendra staff pick, pack and dispatch; delivery partners take it the last mile.',
        icon: 'Truck',
      },
      {
        title: 'Transparent settlement',
        body: 'Every order, commission and payout is visible — no guesswork, weekly cycle.',
        icon: 'Receipt',
      },
      {
        title: 'A trusted green storefront',
        body: 'Earn the authentic-circular badge and build a name as a local, sustainable maker.',
        icon: 'Leaf',
      },
    ],
  },
  flowNode: 'impact',
  proof: {
    title: 'You make it. We handle selling it.',
    body: 'Stock your goods at a Local SevaKendra and Sahayog Bazaar runs the storefront, orders, delivery and returns — settling your earnings on a transparent weekly cycle. On consignment, the stock stays yours until it sells.',
  },
  units: [
    { label: 'Sahayog Bazaar', href: '/coming-soon/sahayog-bazaar' },
    { label: 'Membership', href: '/coming-soon/membership' },
  ],
  whatsappMessage:
    'Hi SevaPremi — I make eco-friendly / sustainable products and want to become an EcoMerchant and stock them at a SevaKendra.',
  primaryCta: { label: 'List on Sahayog Bazaar', href: '/coming-soon/sahayog-bazaar' },
  related: ['business', 'saathi', 'ngo', 'volunteer'],
} satisfies StakeholderPage;

export default ecomerchant;
