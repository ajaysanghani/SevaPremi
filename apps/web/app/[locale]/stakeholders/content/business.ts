import type { StakeholderPage } from './_schema';

const business = {
  slug: 'business',
  personas: ['innovator'],
  eyebrow: 'For Local Businesses & Artisans',
  icon: 'Store',
  accent: 'success',
  headline: { pre: 'Sell what you make to a ', accent: 'community that cares', post: '.' },
  lede: 'List sustainable, locally-made goods on Sahayog Bazaar, deposit them at a SevaKendra near you, and reach verified local buyers — with orders, fulfilment and delivery handled for you.',
  seo: {
    title: 'SevaPremi for Local Businesses & Artisans — sell on Sahayog Bazaar',
    description:
      'Artisans, SHGs and green producers sell on SevaPremi Sahayog Bazaar to a verified local buyer base, with low commission, transparent weekly settlement and local Kendra fulfilment.',
  },
  problem: {
    title: 'You make great things. The trusted local channel is missing.',
    body: 'Artisans, SHGs and green producers struggle to reach buyers who value the work — and big marketplaces bury you and take a cut.',
  },
  participate: {
    title: 'How you take part',
    steps: [
      {
        title: 'Apply to sell',
        body: 'List your products on Sahayog Bazaar in a few steps.',
        icon: 'ClipboardCheck',
      },
      {
        title: 'Operate or supply a Kendra',
        body: 'Run a hyperlocal hub or stock one near you.',
        icon: 'Store',
      },
      {
        title: 'List your products',
        body: 'Show your catalogue to buyers who want sustainable goods.',
        icon: 'ShoppingBag',
      },
      {
        title: 'Fulfil locally',
        body: 'Receive orders and deliver in your own area.',
        icon: 'Truck',
      },
    ],
  },
  benefits: {
    title: 'What you get',
    items: [
      {
        title: 'A verified buyer base',
        body: 'Reach members and neighbours who care where things come from.',
        icon: 'Users',
      },
      {
        title: 'Low commission',
        body: 'Free listing for Saathi and NGO sellers; modest fees elsewhere.',
        icon: 'Coins',
      },
      {
        title: 'Settled weekly',
        body: 'Track every order and get paid on a clear, transparent weekly cycle.',
        icon: 'Wallet',
      },
      {
        title: 'A sustainable storefront',
        body: 'Build a reputation as a trusted, local, green maker.',
        icon: 'Leaf',
      },
    ],
  },
  flowNode: 'impact',
  proof: {
    title: 'Sell through your local Kendra.',
    body: 'Deposit your goods at a SevaKendra near you. We handle the storefront, orders and delivery, and settle your earnings on a transparent weekly cycle.',
  },
  units: [
    { label: 'CoCreation Hub', href: '/cocreation-hub' },
    { label: 'Sahayog Bazaar', href: '/coming-soon/sahayog-bazaar' },
    { label: 'Membership', href: '/coming-soon/membership' },
  ],
  whatsappMessage:
    'Hi SevaPremi — I run a local / sustainable business and want to sell on Sahayog Bazaar or operate a Kendra.',
  primaryCta: { label: 'List on Sahayog Bazaar', href: '/coming-soon/sahayog-bazaar' },
  related: ['ngo', 'saathi', 'volunteer', 'diaspora'],
} satisfies StakeholderPage;

export default business;
