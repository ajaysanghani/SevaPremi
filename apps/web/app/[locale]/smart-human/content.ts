import type { DeckPage } from '@/lib/decks/schema';

/**
 * Typed, editable content for /smart-human — the English "Pocket Superpower"
 * page, and the original the other languages translate: ../smart-manav (Hindi,
 * from its own deck), ../smart-manoos (Marathi) and ../smart-manas (Gujarati),
 * both web-only translations of this file. Keep all four in step.
 *
 * Every slide of content/decks/pocket-superpower/en/deck.pptx is one entry in
 * `sections`, copied from that folder's extracted.json (numbers and sources
 * verbatim). Presenter-only material is left out: speaker notes, the
 * "Worth sharing? Pass it on." footers, slide 20's "add a local example" note,
 * and slide 28's helpline hours (the deck says verify before distributing).
 *
 * i18n is postponed (docs/i18n-postponed.md), so copy lives here rather than in
 * a next-intl catalog. Refresh workflow: docs/community/pocket-superpower.md.
 */
/** Slides 30–31. Both decks keep their references in English, so both pages share these. */
export const REFERENCES_RESEARCH = [
  'Lu Y. et al. (2026). Interventions for internet, smartphone and gaming addictions: umbrella review and meta–meta-analysis. J Med Internet Res 28:e81705.',
  'Lu Y. et al. (2025). Umbrella review of interventions for digital addiction. J Med Internet Res 27:e59656.',
  "Vuorre M., Orben A., Przybylski A.K. (2021). No evidence that associations between adolescents' digital engagement and mental health have increased. Clinical Psychological Science 9(5).",
  'Odgers C.L. (2024). The great rewiring: is social media really behind an epidemic of teenage mental illness? Nature 628.',
  'Radesky J. et al. (2023). Device use to calm young children and later emotional regulation. JAMA Pediatrics.',
  'Keller J. et al. (2021). A mobile intervention for self-efficacious and goal-directed smartphone use: RCT. JMIR mHealth.',
  'Wellspent RCT (2026). Promoting self-regulated social media use with a mobile app. JMIR mHealth uHealth 14:e56824.',
  'Gupta P. et al. (2022). IAP Guidelines on Screen Time and Digital Wellness. Indian Pediatrics 59:235–244. iapindia.org',
  'Indian Journal of Psychiatry (2025). Smartphone addiction among Indian medical students: meta-analysis (24 studies; pooled 60%, I²=99.4%).',
  'Sharma M.K. et al. (2017). Technology Addiction Survey (n=2755, Bengaluru). Indian J Psychological Medicine 39(4):495–499.',
];

export const REFERENCES_POLICY = [
  'Bastani H. et al. (2025). Generative AI without guardrails can harm learning. PNAS (Wharton field experiment).',
  'UNESCO (2023, 2026). Global Education Monitoring Report — technology in education; national phone-policy counts.',
  'Amnesty International (2023). Driven into the Darkness — algorithmic amplification on teen accounts.',
  'Brignull H. Deceptive Patterns (deceptive.design); OECD (2022) Dark Commercial Patterns; CCPA India, Dark Patterns Guidelines (Nov 2023).',
  'Center for Humane Technology — Ledger of Harms; The Attention Economy. humanetech.com',
  'Haidt J. (2024). The Anxious Generation. anxiousgeneration.com — four norms. (Causal claims contested; see Odgers 2024.)',
  'Smartphone Free Childhood UK — Parent Pact. Wait Until 8th, US — 10-family activation mechanic.',
  'PTI / Deccan Herald / VOA (2022) — Mohityanche Vadgaon. Deccan Herald (Dec 2025) — Halaga, Belagavi; Nagapur, Beed.',
  'Digital Personal Data Protection Act 2023, Secs 2(f), 9(1), 9(3); DPDP Rules 2025 (MeitY). Karnataka Draft Policy on Responsible Digital Use (2026, with NIMHANS).',
  'NIMHANS SHUT Clinic — nimhans.ac.in. Tele-MANAS 14416 (Govt of India). RBI / NPCI / I4C public fraud advisories.',
];

export const smartHuman = {
  slug: 'smart-human',
  path: '/smart-human',
  lang: 'en',
  languageTag: 'en-IN',
  source: { kind: 'pptx', deck: 'pocket-superpower/en' },
  personas: ['sevapremi', 'leader', 'influencer', 'connector'],
  assetBase: '/decks/pocket-superpower/en',
  ogImage: '/decks/pocket-superpower/en/og.png',
  pledgePath: '/pledge',

  seo: {
    title: 'Pocket Superpower for adults — Is the phone yours, or are you the phone’s?',
    description:
      'A free talk for adults, 18 and above, readable in full: how phone habits are built, the scams and games aimed at you, what your phone really costs, and seven things to do today.',
    keywords: [
      'screen time',
      'phone addiction',
      'digital wellbeing',
      'smartphone habits adults India',
      'IAP screen time guidelines',
      'parents',
      'SevaPremi',
    ],
  },

  hero: { eyebrow: (slides) => `Free talk · ${slides} slides`, startLabel: 'Start' },

  languageSwitch: { label: 'Choose a language' },

  ageNotice: {
    text: "Under 18? This page isn't for you.",
    linkLabel: 'See Kids Zero Mobile Phone',
    href: '/kids-zero-mobile-phone',
  },

  toc: {
    label: 'Contents',
    chapters: [
      { label: 'Your number', from: 2 },
      { label: 'How it starts', from: 3 },
      { label: 'How the habit is built', from: 5 },
      { label: 'The evidence', from: 12 },
      { label: 'The genie', from: 15 },
      { label: 'Operating systems', from: 22 },
      { label: 'Do it today', from: 26 },
      { label: 'Use it like that', from: 29 },
      { label: 'References', from: 30 },
      { label: 'For adults (18+)', from: 32 },
      { label: 'Safety', from: 33 },
      { label: 'Ads & attention', from: 35 },
      { label: 'Wants vs needs', from: 36 },
      { label: 'The real cost', from: 39 },
    ],
  },

  slideLabel: 'Slide',

  sections: [
    {
      n: 1,
      kind: 'title',
      title: 'Pocket Superpower',
      question: "Is the phone yours, or are you the phone's?",
      audience: 'For adults, 18 and above: for yourself, and for the parent in you.',
      tagline: 'SevaPremi · Delay & Displace',
    },
    {
      n: 2,
      kind: 'stats',
      title: 'Look in the mirror first',
      lead: 'Before anyone tells you anything — check your own number.',
      stats: [
        { value: '4 hrs', label: 'every day' },
        { value: '1,460 hrs', label: 'every year' },
        { value: '61 days', label: 'out of 365' },
        { value: '~10 years', label: 'by age 60, on the phone alone' },
      ],
      note: '4 hrs/day is illustrative. Indian youth self-reported averages run 4–5+ hrs/day across surveys; check your own device data.',
      callouts: [
        "Right now: open Settings → Screen Time / Digital Wellbeing. Look at your number. You don't have to tell anyone.",
      ],
      closing: "The question isn't how much. It's: in those hours, who won — you, or someone else?",
    },
    {
      n: 3,
      kind: 'ladder',
      title: 'It starts at the lap',
      lead: "Overuse doesn't arrive suddenly. It grows slowly, from inside the home.",
      sources:
        'Sources: IAP Screen Time Guidelines 2022 (Indian Pediatrics); Radesky et al., JAMA Pediatrics 2023 — using devices to calm young children was associated with poorer later emotional regulation (association, not proof of cause).',
      steps: [
        {
          label: 'During pregnancy',
          text: 'Screen time displaces sleep and movement. The effect lands on the mother — and both sleep and movement matter in pregnancy. (Direct effect on the baby: evidence is thin.)',
        },
        {
          label: 'Ages 0–2',
          text: 'IAP says: zero screen. At this age the brain is built by faces, voices and touch — not screens. The screen takes that time away.',
        },
        {
          label: 'Ages 2–5',
          text: "This is where 'phone so he'll eat' begins. The child doesn't learn to eat — he learns to watch.",
        },
        {
          label: 'Ages 6–12',
          text: "First phone of their own, usually 'for studies'. Apps don't see age — they only see time.",
        },
        {
          label: '13+',
          text: "By now it's a habit. Now we say 'control yourself'. Thirteen years late.",
        },
      ],
    },
    {
      n: 4,
      kind: 'cards',
      title: '"It keeps him quiet"',
      eyebrow: 'For parents',
      lead: "The honest version: the phone doesn't soothe the child — it relieves an exhausted parent.",
      sources:
        'Sources: Radesky et al., JAMA Pediatrics (2023); IAP family media plan 2022. Note: these show association, not proven causation.',
      items: [
        {
          title: 'What happens',
          body: "The child is crying. Won't eat. Guests have come. Hand over the phone — quiet in two minutes. It works. That's exactly why it gets repeated.",
        },
        {
          title: 'What gets learned',
          body: "The child doesn't learn to handle discomfort. He learns that discomfort calls for a screen. That's the root the habit grows from.",
        },
        {
          title: "Nobody's fault",
          body: "No parent is a villain here. The exhaustion is real and help is scarce. But the easiest route isn't the cheapest — the bill arrives ten years later.",
        },
        {
          title: 'Instead',
          body: 'One box: two toys, a notebook, crayons. When guests come, that comes out. Hard the first week, habit by the third.',
        },
      ],
    },
    {
      n: 5,
      kind: 'cards',
      title: "The habit isn't accidental — it's built",
      lead: 'Five layers, each with its own business. No villains — design simply follows the money.',
      items: [
        { title: 'Handset makers', body: 'Cheap phone, easy EMI' },
        { title: 'Networks', body: 'Unlimited data, free OTT' },
        { title: 'Shopping', body: 'Offers, sales, notifications' },
        { title: 'Social media', body: 'Algorithm, infinite scroll' },
        { title: 'Groups', body: 'Forwards, fake news' },
      ],
      note: "This isn't an accusation — it's the business structure. Every company tells its shareholders the same thing.",
      closing:
        'Each layer wants something different. The result is the same: more of your time on the screen.',
    },
    {
      n: 6,
      kind: 'cards',
      title: 'Layers 1 & 2: Handsets and networks',
      lead: 'What comes cheap usually charges you another way.',
      sources:
        'Sources: public tariff pages of Indian telecom operators; TRAI Performance Indicator Reports. Paid pre-installation is standard industry practice.',
      items: [
        {
          title: 'Handsets: price fell, use rose',
          body: "Apple, Samsung, Oppo, Vivo — different price points, same playbook. A ₹6,000 smartphone on a ₹500 EMI — now in nearly every hand. That's good: studies, UPI, work, government services. But out of the box, every app's notifications are ON. Turning them off is something you must learn — it isn't the default.",
        },
        {
          title: 'Pre-installed apps',
          body: "Many budget phones ship with games, shopping and news apps already on them. The maker is paid to put them there. Often they can't be removed. You never chose them — yet there they are on the home screen.",
        },
        {
          title: "Networks: what 'unlimited' means",
          body: "Jio, Airtel, Vi — 1.5–2 GB a day, reset every night. Data you don't use today is gone tomorrow — so your brain says 'use it up'. That's design, not generosity.",
        },
        {
          title: 'The free OTT bundle',
          body: "A 'free' Netflix or Hotstar subscription bundled with your recharge. Nothing is free — its job is to keep you from switching networks, and to add hours to your screen day.",
        },
      ],
    },
    {
      n: 7,
      kind: 'cards',
      title: 'Layer 3: the shop lives in your pocket',
      lead: "Amazon, Flipkart, Zomato, Swiggy, Zepto, Blinkit — the job isn't selling goods, it's manufacturing need.",
      sources:
        "Design patterns: Brignull, 'Deceptive Patterns' (deceptive.design); OECD Dark Commercial Patterns report 2022; India's CCPA Dark Patterns guidelines, Nov 2023.",
      items: [
        {
          title: 'The 10 p.m. notification',
          body: "\"Hungry?\" — that isn't a question, it's a suggestion. You weren't hungry. Now you are. The timing is deliberate: when you're tired and your judgement is weakest.",
        },
        {
          title: '"Only 2 left"',
          body: "A sentence engineered to create urgency. Countdown timers, 'today only', 'sale ending' — all built for one purpose: don't let you think.",
        },
        {
          title: 'One-tap ordering',
          body: 'Card saved, address saved, no OTP. Friction removed — because at every extra step, some people stop and think. Your stopping is their loss.',
        },
        {
          title: 'What to do',
          body: "Turn shopping and food app notifications fully off. Don't save the card. 'Add to cart, wait 24 hours' — then see whether you actually wanted it.",
        },
        {
          title: 'Ten minutes, or ten steps?',
          body: 'Zepto, Blinkit — ten-minute delivery for a ₹20 packet of biscuits, when the shop is one floor down. The app isn’t wrong to exist. The question is why the ten-second walk lost. Before the next order: could you just go get it?',
        },
      ],
    },
    {
      n: 8,
      kind: 'cards',
      style: 'flow',
      title: 'Layer 4: the algorithm reads you',
      lead: 'YouTube, Instagram, Facebook — every feed is different, because every weakness is different.',
      sources:
        "Sources: Center for Humane Technology, 'The Attention Economy' (humanetech.com); The Social Dilemma (2020).",
      items: [
        { title: 'You pause', body: 'Half a second longer on one video' },
        { title: 'Signal logged', body: 'Pauses, rewatches, scroll speed' },
        { title: 'The model learns', body: '"What does this person stop for?"' },
        { title: 'The feed changes', body: 'More of the same — and you stop more' },
      ],
      closing:
        "This isn't the 'best' content. It's the content you stop for most. Those are two different things.",
    },
    {
      n: 9,
      kind: 'cards',
      title: 'One algorithm, four different traps',
      lead: 'Find yourself in one of these. That itself is the evidence.',
      sources:
        "Sources: Amnesty International, 'Driven into the Darkness' (2023) — algorithm tests on teen accounts; Valkenburg et al. — effects are not uniform; a small group is affected much more.",
      items: [
        {
          title: 'Child (7–12)',
          body: "Opened one cartoon. The next played by itself. The third is faster and brighter. 'Just one more' — because no moment to stop was ever built in. The game has a 'daily reward': miss a day and the streak breaks. The child isn't playing — he's marking attendance.",
        },
        {
          title: 'Teen girl',
          body: "She paused on one fitness reel. The feed read it as 'liked'. Now half the feed is bodies, faces, skin, diets. Nobody is telling her to compare — but comparison is happening, daily, every scroll. The feed doesn't know it's causing harm; it only knows she stopped.",
        },
        {
          title: 'Teen boy',
          body: "One gaming clip, then a 'motivation' reel, then an angry argument video. Anger is the stickiest thing there is — so the feed brings more. Two weeks later the world feels full of fights. The world didn't change. The feed did.",
        },
        {
          title: 'Adults — parents too',
          body: "Paused on one political post. Now the feed serves whatever hardens what you already believed. It feels like 'everyone thinks this'. No — only your feed thinks this. Before lecturing the children, look at your own feed.",
        },
      ],
    },
    {
      n: 10,
      kind: 'cards',
      title: 'Layer 5: the group you never joined',
      lead: 'WhatsApp is the plainest app there is — and the most time disappears here, uncounted.',
      sources:
        "Sources: public advisories from India's I4C and RBI/NPCI; WhatsApp forwarding-limit policy (since 2019).",
      items: [
        {
          title: 'Added without being asked',
          body: "School, society, relatives, office, old friends, 'just for fun'. Forty groups in all. You've never posted in thirty-nine of them. Each still asks for your attention daily.",
        },
        {
          title: 'The forward factory',
          body: "Morning 'good morning', an afternoon throwaway video, an evening 'shocking news'. Mostly unchecked, some outright false. Nobody forwards it with bad intent — they just forward it.",
        },
        {
          title: 'Links that eat money',
          body: "'You've won a lucky draw', 'update your KYC', 'download this APK'. India's fastest-growing fraud starts right here — and the likeliest victims are the ones who got a phone last: our parents and grandparents.",
        },
        {
          title: 'Do this today',
          body: "Any group you haven't posted in for 30 days — Mute (always), then Exit. Nobody will mind. And before every forward, one question: who made this, and why?",
        },
      ],
    },
    {
      n: 11,
      kind: 'pair',
      title: "Why willpower alone doesn't work",
      lead: "It isn't a fair fight — and it isn't your weakness.",
      sources:
        'Sources: Center for Humane Technology; Wellspent RCT (JMIR mHealth 2026) — changing the environment cut ~29 min/day on the worst app.',
      joiner: 'vs',
      panels: [
        { title: 'One brain (yours)', lines: ['Tired. Hungry. Exam stress. 11 at night.'] },
        {
          title: '10,000+',
          subtitle: 'engineers and A/B tests',
          lines: [
            'A bowling machine that learns your weakness every ball. Daily. Tested on millions.',
          ],
        },
      ],
      closing: "So the plan isn't 'I'll control it'. The plan is: change the environment.",
    },
    {
      n: 12,
      kind: 'columns',
      title: "What's settled, and what's still argued",
      lead: "Correlation ≠ causation. We'll only stand where the ground is solid.",
      sources:
        'Sources: Lu et al., JMIR 2026;28:e81705 (umbrella review); Vuorre, Orben & Przybylski 2021, Clin Psych Sci; Odgers 2024, Nature; UNESCO GEM Report 2023.',
      columns: [
        {
          title: 'Settled (displacement)',
          items: [
            'Sleep shrinks — phone in the bedroom = later nights, less sleep',
            "Bodies move less — the hour that went to scrolling didn't go to play",
            'Less face-to-face time — friends together, everyone looking down',
            'Attention fragments — a phone merely present (even off) lowers working memory',
          ],
        },
        {
          title: 'Still argued (causation)',
          items: [
            '"Phones cause depression" — in large studies the link is small and correlational',
            'Direction unclear: do sad people use phones more, or do phones make people sad?',
            "Effects aren't uniform — large for a small group, small for most",
          ],
        },
      ],
      closing: "So we don't say 'addiction'. We say 'problematic use'.",
    },
    {
      n: 13,
      kind: 'stats',
      title: 'Where India stands — in honest ranges',
      lead: 'The numbers depend on the scale and the sample, so: ranges, not a single figure.',
      sources:
        'Sources: Indian J Psychiatry 2025 meta-analysis (I²=99.4%); Gujarat school study 2023; Kerala college study; IAP Guidelines, Indian Pediatrics 2022.',
      stats: [
        {
          value: '25–64%',
          label:
            'Indian adolescents/young adults showing problematic phone use (varies by scale and sample)',
        },
        {
          value: '~60%',
          label:
            "Indian medical students (24 studies pooled) — but extremely heterogeneous; read as 'high and variable'",
        },
        {
          value: '1–25%',
          label: 'Families actually meeting IAP screen limits, by age band (southern India, 2025)',
        },
      ],
      box: {
        title: 'IAP (Indian Academy of Pediatrics) 2022 — for parents:',
        items: [
          '0–2: zero screen',
          '2–5: max 1 hr/day, co-viewed',
          '5–10: under 2 hrs',
          "10+: sleep, play, study, family first — screens get what's left",
        ],
      },
    },
    {
      n: 14,
      kind: 'columns',
      title: 'India has already done it',
      lead: 'Real Indian communities are already doing this — together.',
      sources:
        'Sources: PTI/Deccan Herald/VOA reporting on Mohityanche Vadgaon (Sept–Oct 2022); Deccan Herald on Halaga and Nagapur (Dec 2025); DPDP Act 2023, Secs 2(f), 9(1), 9(3).',
      columns: [
        {
          title: 'Mohityanche Vadgaon, Sangli (Maharashtra)',
          items: [
            'Temple siren at 7:00 p.m. daily → the whole village turns off phones + TV till 8:30',
            '3,500 people, 750 homes. Started 15 August 2022',
            "Who decided? The women's gram sabha",
            'Who went door to door? ASHA workers, anganwadi sevikas, retired teachers',
            'Who watches? The ward committee. And the neighbours.',
            'Copied since: Halaga (Belagavi, 12,000 people, 7–9 p.m.), Nagapur (Beed), 5+ Sangli villages',
          ],
        },
        {
          title: 'Your legal right',
          items: [
            'DPDP Act 2023, Section 9(3): Tracking any child under 18, monitoring their behaviour, or showing them targeted advertising is prohibited for platforms.',
            'Consent does not unlock it. This is law.',
          ],
        },
      ],
    },
    {
      n: 15,
      kind: 'quote',
      title: "There's a genie in your pocket.",
      lines: ['Unlimited wishes.', 'And you asked for… three jokes?'],
    },
    {
      n: 16,
      kind: 'ladder',
      title: 'The ladder: where was your last hour?',
      lead: 'From passive watching to active making — same phone, different you.',
      sources:
        "Framework: Bloom's taxonomy and the Center for Humane Technology's passive-vs-active use distinction.",
      steps: [
        { label: 'Consume', text: 'Just watched. Scroll.' },
        { label: 'Curate', text: 'Chose, saved, shared' },
        { label: 'Analyse', text: 'Understood. Questioned. Took notes.' },
        { label: 'Create', text: 'Made something — video, code, song' },
        { label: 'Synthesise', text: 'Combined different things into something new' },
      ],
      ends: { low: '← Here you are the PRODUCT', high: 'Here you are the OWNER →' },
    },
    {
      n: 17,
      kind: 'rows',
      title: "Your own life: 'watched it? now do it'",
      lead: 'Passive → active, same phone',
      sources:
        'Evidence: exercise-based interventions showed the largest effects (moderate aerobic, ~3×/week, 12 weeks) — JMIR 2026 umbrella review.',
      headers: { from: 'Consume', to: 'Create' },
      rows: [
        {
          label: 'Skill',
          from: 'Watching a guitar/cooking/coding video',
          to: "Watch 20 min → do 20 min. Daily. In 90 days you're a player.",
        },
        {
          label: 'Language',
          from: 'Laughing at language reels',
          to: '10 min a day with an app or AI — basic Korean/Japanese/English in 6 months.',
        },
        {
          label: 'Mind',
          from: "Someone else's highlight reel",
          to: 'A 3-line voice-note journal daily. Listen to yourself a year later.',
        },
        {
          label: 'Body',
          from: 'Watching a fitness influencer',
          to: 'Set a timer, 15-min workout. The phone is a coach, not a screen.',
        },
      ],
    },
    {
      n: 18,
      kind: 'cards',
      title: 'Family: the phone between you, not instead of you',
      lead: 'The same device can be a wall or a bridge.',
      sources:
        'Sources: Mohityanche Vadgaon model (2022); IAP family media plan 2022; RBI/NPCI public advisories on UPI fraud.',
      items: [
        {
          title: "Record your grandparents' stories",
          body: "Voice memo on. 'How did you two marry?' Ten years on, that recording will be the most valuable file in the house. Have AI transcribe it into a small book.",
        },
        {
          title: "Become the family's tech guard",
          body: "Teach your parents to spot UPI fraud, OTP scams, fake calls. A 12-year-old can be the household's cyber-security officer.",
        },
        {
          title: 'Build the household budget together',
          body: 'One shared sheet: groceries, electricity, fees. The child learns money, the parents get help. Ten minutes a month.',
        },
        {
          title: 'One phone-free hour, the whole house',
          body: "The Vadgaon method: 7–8:30 daily. Everyone's phone in one basket. Talk, eat, play. Odd for three days. Not on the fourth.",
        },
      ],
    },
    {
      n: 19,
      kind: 'columns',
      title: 'Study: ask AI for questions, not answers',
      lead: 'AI can be a tutor or a cheating machine. The difference is one line.',
      sources:
        'Source: Bastani et al. (Wharton/PNAS 2025) — unrestricted GPT raised practice scores but lowered exam scores; a tutor-mode AI (hints, no answers) avoided the harm.',
      columns: [
        {
          title: "What doesn't work",
          items: [
            '"Write the answer on photosynthesis"',
            '→ Got the answer. Understood nothing.',
            '→ The same question came round in the exam — blank page.',
            "→ You are AI's product.",
          ],
        },
        {
          title: 'Three prompts that work',
          items: [
            '"Explain photosynthesis to me like I\'m 12, then ask me 3 questions and check my answers."',
            '"This is my answer. What\'s wrong with it? Hints only, don\'t give the answer."',
            '"Give me 5 MCQs on this topic, one at a time. Explain when I\'m wrong."',
          ],
        },
      ],
      closing: "Remember: AI gets things wrong too. That's why the quiz step matters.",
    },
    {
      n: 20,
      kind: 'cards',
      title: 'Work: build · document · sell',
      lead: 'The same phone that eats hours can be the whole office.',
      items: [
        {
          title: 'Build',
          body: 'A poster in Canva. Code with AI. Product photos on the phone camera. A small site with free tools. First version in a day — not perfect, just ready.',
        },
        {
          title: 'Document',
          body: "Write what you learned in five lines — LinkedIn, Insta, WhatsApp status. After 100 days that's your portfolio, before any degree.",
        },
        {
          title: 'Sell / teach',
          body: "Set up the corner shop's Google listing. Teach your younger sibling — record it. Whatever skill you have, teach it to five people. Money later, trust first.",
        },
      ],
      closing:
        'The two hours you give to reels can become a skill, a portfolio, or a small income in six months. Same phone.',
    },
    {
      n: 21,
      kind: 'spirals',
      title: 'Two spirals — one phone',
      lead: 'Same device, opposite directions. The first twenty minutes decide which.',
      sources:
        'Source: self-efficacy as the mechanism — Keller et al., JMIR 2021 (RCT): gains in self-efficacy by day 20 predicted lower problematic use at follow-up.',
      spirals: [
        {
          direction: 'down',
          title: 'Downward',
          steps: [
            'Scroll (nothing to watch, just scroll)',
            'A little dopamine, then emptiness',
            'Tired. Sleep ruined.',
            "Guilt: 'from tomorrow, definitely'",
            'Tomorrow: more scroll',
          ],
        },
        {
          direction: 'up',
          title: 'Upward',
          steps: [
            '20 minutes of effort (small, specific)',
            'One small output — a real thing',
            "'I can do this' — confidence",
            'Bigger effort, better sleep',
            'Tomorrow: a bigger output',
          ],
        },
      ],
    },
    {
      n: 22,
      kind: 'cards',
      title: 'The daily operating system',
      lead: 'These are environment rules, not willpower rules. Start with the first two.',
      sources:
        "Sources: Wellspent RCT, JMIR mHealth 2026 (friction/nudges: ~29 min/day less on the worst app); Karnataka draft 'Responsible Digital Use' policy 2026.",
      items: [
        {
          title: 'The phone sleeps outside the bedroom',
          body: 'A ₹200 alarm clock. The single biggest change.',
        },
        {
          title: 'First 30 + last 30 minutes: no screen',
          body: "The morning mind is yours, not a feed's.",
        },
        {
          title: 'Notifications from people only',
          body: "Every app's notifications off. Calls only, people only. Apps don't get to summon you.",
        },
        {
          title: 'One offline hour, daily',
          body: '7:00–8:30 — the Vadgaon rule. Whole house. Phones in the basket.',
        },
        {
          title: 'Make one thing a day',
          body: 'Anything: five lines, one photo edit, one line of code, one recording.',
        },
        {
          title: 'Add friction',
          body: 'Greyscale on. Social apps off the home screen. Three taps away = ~40% less use.',
        },
      ],
    },
    {
      n: 23,
      kind: 'cards',
      title: 'The household operating system',
      eyebrow: 'For parents',
      lead: 'Four rules, set once',
      sources:
        'Sources: IAP family media plan 2022; the four norms in Haidt, The Anxious Generation (2024); Smartphone Free Childhood UK Parent Pact. Note: these ages are norms, not law.',
      items: [
        {
          title: 'You first',
          body: "Dinner table = phone-free, parents included. Children copy your behaviour, not your rule. If you can't do it, don't expect them to.",
        },
        {
          title: 'Charging station in the living room',
          body: 'At night, all phones in one place — yours too. No screens in bedrooms. Set once, and the daily argument ends.',
        },
        {
          title: 'Offline 7:00–8:30 daily',
          body: 'The Vadgaon rule at home. Food, talk, play, study. Odd the first week, normal the second.',
        },
        {
          title: "'When do we give a phone' — not alone",
          body: "Talk to the parents of five of your child's friends. Decide together: no smartphone before 14, no social media before 16. Then the 'everyone has one' fight ends.",
        },
      ],
    },
    {
      n: 24,
      kind: 'days',
      title: 'The 7-day challenge — with a friend',
      lead: 'One small dare a day. Keep score. 5 out of 7 wins.',
      sources:
        'Design principle: peer commitment > solo willpower — the mechanism behind every successful Indian village and the UK/US parent pacts.',
      days: [
        {
          label: 'Day 1',
          text: "Screenshot your screen time. Send it to your friend. That's all.",
        },
        { label: 'Day 2', text: "Every app's notifications off. Calls only." },
        { label: 'Day 3', text: 'Phone outside the bedroom. Wake to a clock.' },
        { label: 'Day 4', text: 'One hour, whole house offline. The basket.' },
        { label: 'Day 5', text: 'Make one thing. Show your friend.' },
        { label: 'Day 6', text: 'Study one topic with AI in tutor mode. Take the quiz.' },
        { label: 'Day 7', text: 'Screenshot again. Compare with Day 1. Celebrate.' },
      ],
      closing:
        "Rule: the score doesn't count without a friend. One person loses to a bowling machine. Two don't.",
    },
    {
      n: 25,
      kind: 'pair',
      title: 'Remember two words',
      panels: [
        {
          title: 'Delay',
          subtitle: 'Pause',
          lines: [
            'Hand reaching for the phone → stop 10 seconds.',
            '"What am I looking for?"',
            'Usually the answer: nothing.',
          ],
        },
        {
          title: 'Displace',
          subtitle: 'Replace',
          lines: [
            'Put a person in the scrolling hour, or a thing you make.',
            "Don't leave the space empty — it refills.",
          ],
        },
      ],
      closing: "Less phone isn't the goal. More life is the goal.",
    },
    {
      n: 26,
      kind: 'actions',
      title: 'Today — seven things',
      lead: 'The first three take five minutes. The other four, this week.',
      caution: 'Start with any one. Attempting all seven at once is the most common mistake.',
      items: [
        "Open Settings → Screen Time and look at your number. You don't have to tell anyone.",
        'Pick the one app that eats the most time — turn its notifications off right now.',
        'Remove your saved card from shopping and food apps.',
        "Any WhatsApp group you haven't posted in for 30 days — Mute, then Exit.",
        'Tonight, phone outside the bedroom. Buy a ₹200 alarm clock.',
        'Set a 7:00–8:30 offline hour at home. On day one, you put your phone down first.',
        'Send this deck to three people — a friend, someone older, someone younger. Then ask: which one are you?',
      ],
    },
    {
      n: 27,
      kind: 'pledge',
      title: 'Not alone — with ten',
      lead: "The 10-Person Pledge: it doesn't activate until ten sign.",
      sources:
        'Mechanic adapted from Wait Until 8th (US): the pledge activates only when 10 families in one grade sign — 155,000+ families, 58,000+ schools. And Smartphone Free Childhood (UK): 140,000+ parents in 8 months.',
      pledgeLabel: 'The pledge:',
      pledgeText:
        'I will pick up my phone on purpose, not on reflex. One hour offline daily, one thing made daily — and with my ten.',
      stepsTitle: 'How it works:',
      steps: [
        'You sign (name + class/hostel/street)',
        'Nine more from the same unit sign',
        'At ten the group activates — the 7-day challenge together',
        'Weekly scores, a monthly meet-up',
      ],
      unitNote: 'Any ten: a class, a hostel floor, a street, cousins, a team. You pick the unit.',
      ctaLabel: 'Take the 10-Person Pledge',
    },
    {
      n: 28,
      kind: 'helplines',
      title: "If it's beyond habit — help exists, and it's free",
      lead: "For most people this is a habit. For some it's more. Both are fine.",
      sources:
        'Sources: nimhans.ac.in/departments/service-for-healthy-use-of-technology; NIMHANS helpline (Nov 2022); AIIMS BAC; Tele-MANAS, Govt of India.',
      services: [
        {
          name: 'NIMHANS SHUT Clinic, Bengaluru',
          detail:
            "Service for Healthy Use of Technology — India's first technology de-addiction clinic (2014). Digital Detox Helpline (free).",
          phones: [
            { label: '94808 29675', tel: '+919480829675' },
            { label: '080-26685948', tel: '+918026685948' },
          ],
          email: 'shutclinic@gmail.com',
        },
        {
          name: 'AIIMS Behavioural Addictions Clinic, Delhi',
          detail: 'Dept of Psychiatry / NDDTC · weekly OPD',
          phones: [],
        },
        {
          name: 'Tele-MANAS',
          detail: 'Govt of India · free',
          phones: [{ label: '14416', tel: '14416' }],
        },
      ],
      whenTitle: 'When should you go? When:',
      when: [
        'Sleep, studies, relationships — two of the three are breaking',
        'You tried to stop, and within two weeks you were back',
        'Without the phone: panic, anger, or low mood',
      ],
      verifyNote:
        'Please check current timings with the service before you call or share — hours change.',
    },
    {
      n: 29,
      kind: 'quote',
      title: 'You carry a power in your pocket',
      lines: [
        'that no generation of humans has ever had.',
        'Use it like that.',
        "First wish, right now: turn off one app's notifications. Then the next. Then send this to someone.",
      ],
    },
    {
      n: 30,
      kind: 'references',
      title: 'References (1/2)',
      lead: 'Peer-reviewed and authoritative sources for every data slide',
      items: REFERENCES_RESEARCH,
    },
    {
      n: 31,
      kind: 'references',
      title: 'References (2/2)',
      lead: 'Policy, movements, and Indian reporting',
      items: REFERENCES_POLICY,
    },
    {
      n: 32,
      kind: 'cards',
      extension: true,
      title: 'For adults, 18 and above',
      eyebrow: 'Beyond the deck · 18+',
      lead: "From here on it's about adults: our money, the scams aimed at us, the late nights we choose ourselves.",
      items: [
        {
          title: 'Your phone, your call',
          body: 'Nobody sets your limits for you any more. That makes the choices on the next slides yours to make — and yours to keep.',
        },
        {
          title: 'Your money',
          body: 'EMIs, recharges, subscriptions and late-night orders all come out of your own account.',
        },
        {
          title: 'Your example',
          body: 'Children copy what adults do, not what they are told. Your phone habits are the first rules they learn.',
        },
        {
          title: 'Under 18?',
          body: 'This page is not for you. Kids Zero Mobile Phone is: a richer day, without a phone of your own.',
        },
      ],
      link: { href: '/kids-zero-mobile-phone', label: 'Under 18? Kids Zero Mobile Phone' },
    },
    {
      n: 33,
      kind: 'cards',
      extension: true,
      title: 'Scams: the call, the link, the "officer"',
      eyebrow: 'Beyond the deck · Safety',
      lead: 'Most fraud now starts on the phone in your hand. Five patterns cover most of it.',
      sources:
        'Sources: I4C (Ministry of Home Affairs) advisories on "digital arrest" scams; NPCI and bank UPI safety guidance (the PIN is only for paying); National Cyber Crime Helpline 1930 and cybercrime.gov.in (I4C); Chakshu on Sanchar Saathi (Dept of Telecommunications) — all checked Sep 2026.',
      items: [
        {
          title: '"Digital arrest"',
          body: 'No police, CBI, ED or customs officer arrests anyone over a video call. The Indian Cyber Crime Coordination Centre (I4C) says there is no such thing as a "digital arrest" in Indian law, and no real agency asks you to transfer money to "verify" you.',
        },
        {
          title: 'The "refund" that asks for your PIN',
          body: 'Entering your UPI PIN approves a payment out of your account. You never need your PIN to receive money — anyone who says otherwise is taking it.',
        },
        {
          title: 'KYC, electricity and courier links',
          body: 'Never tap a message link to "update" anything. Close it, then open the official app or website yourself.',
        },
        {
          title: 'Easy money',
          body: 'Like-and-earn tasks, "guaranteed" stock tips in WhatsApp groups, instant-loan apps that later harass your contacts. If it pays you for doing nothing, you are what is being sold.',
        },
        {
          title: 'Do this today',
          body: 'Lost money? Call 1930 or report at cybercrime.gov.in straight away — the sooner you report, the better the chance the money can be held. A suspicious call, SMS or WhatsApp but no loss yet? Report it on Sanchar Saathi → Chakshu.',
        },
      ],
      closing:
        "Scammers don't pick foolish people. They pick tired, scared or hopeful ones. Slow down and the scam fails.",
      link: {
        href: '/solution-blueprints/digital-fraud-shield',
        label: 'Solution Blueprint: Digital Fraud Shield',
      },
    },
    {
      n: 34,
      kind: 'cards',
      extension: true,
      title: "Games built so you don't sleep",
      eyebrow: 'Beyond the deck · Games',
      lead: 'Most games are fun, and that is fine. Some are also designed so that there is never a good moment to stop. Know which design you are dealing with.',
      sources:
        'Sources: MeitY blocking orders under IT Act Sec 69A (Sept 2020, Feb 2022); reporting on BGMI’s block (July 2022) and return (May 2023); Moon Active (Coin Master) and King (Candy Crush Saga) game help pages; US FTC settlement with Genshin Impact’s publisher Cognosphere (Jan 2025); Promotion and Regulation of Online Gaming Act, 2025 and company statements (Aug 2025); AASM adult sleep recommendation; WHO, ICD-11 gaming disorder — all checked Sep 2026.',
      items: [
        {
          title: 'Battle royale: "one more match"',
          body: 'BGMI and Free Fire MAX. A squad that is always online, a "play again" button after every match, and no natural place to stop. For the record: the Govt of India blocked PUBG Mobile in Sept 2020 and the original Garena Free Fire in Feb 2022; BGMI was blocked in July 2022 and allowed back in May 2023.',
        },
        {
          title: 'Spins and paid chances',
          body: 'Coin Master refills 5 free spins an hour and sells more. Genshin Impact sells "wishes": a paid chance at a random character. In Jan 2025 its publisher agreed to pay $20 million to settle a US FTC case over its loot boxes.',
        },
        {
          title: 'Lives on a clock',
          body: 'Candy Crush Saga holds 5 lives and gives one back every 30 minutes — so the game calls you back, even at midnight.',
        },
        {
          title: 'Real money',
          body: 'Dream11, MPL, RummyCircle, My11Circle, WinZO and Zupee all ran cash games until Parliament passed the Promotion and Regulation of Online Gaming Act, 2025, which bans online money games; each stopped cash play in Aug 2025. Any app still offering cash play is operating outside the law.',
        },
        {
          title: 'Guard the night',
          body: 'Adults need at least 7 hours of sleep. No games in the last hour before bed, and the phone charges outside the bedroom (slide 22).',
        },
      ],
      note: 'The WHO lists gaming disorder in ICD-11 and says it affects only a small proportion of people who play. If this sounds like you, the free helplines on slide 28 are there.',
    },
    {
      n: 35,
      kind: 'stats',
      extension: true,
      title: 'Ads, and what your feed is actually made of',
      eyebrow: 'Beyond the deck',
      lead: "Not every minute on the phone is the algorithm reading you (slide 8). A lot of it is just adverts — and most of what's left isn't much better.",
      stats: [
        { value: '80%', label: 'of an average feed: junk — noise, outrage, filler' },
        { value: '15%', label: 'okay — mildly useful, forgettable by tomorrow' },
        { value: '4%', label: 'good — worth the time it took' },
        { value: '1%', label: 'excellent — the reason anyone keeps the app at all' },
      ],
      note: 'These four numbers are a rough, illustrative way to sort a feed — not a measured study. Try it: sort your own last hour of scrolling into these four piles.',
      callouts: [
        "Ads and sponsored posts alone often eat 30–40 minutes most days — before the feed even starts 'recommending' anything.",
      ],
      closing:
        'One post in a hundred is worth remembering. The other ninety-nine cost exactly the same amount of time.',
    },
    {
      n: 36,
      kind: 'ladder',
      extension: true,
      title: 'The campaign is bigger than you: seen 25 times, wanted once',
      eyebrow: 'Beyond the deck · Wants vs needs',
      lead: "You didn't wake up wanting a new phone. Someone spent crores making sure you would.",
      sources:
        'Sources: IPL title-sponsor history (BCCI; ESPNcricinfo); BCCI on Dream11 as Team India lead sponsor (2023) and its exit after the 2025 gaming law; Flipkart and Amazon 2025 sale announcements — all checked Sep 2026. The "25 times" ladder is illustrative, not a study.',
      steps: [
        { label: '1st time', text: 'You ignore it.' },
        { label: '5th time', text: 'You recognise it.' },
        { label: '10th time', text: 'It\'s "everywhere".' },
        { label: '20th time', text: '"Maybe I need this."' },
        { label: '25th time', text: "It's in the cart." },
      ],
      callouts: [
        "Phone makers bought cricket's biggest stage: Vivo was the IPL title sponsor in 2018, 2019 and 2021.",
        "Fantasy-gaming apps did too: Dream11 was the IPL title sponsor in 2020, and Team India's lead jersey sponsor from 2023 until the 2025 gaming law.",
        'Shopping apps turn festivals into week-long ad blitzes: Flipkart Big Billion Days and the Amazon Great Indian Festival both opened on 23 September in 2025.',
        'Every "free" app is paid for by ads. On the feed, you are the audience being sold.',
      ],
      closing: 'The desire was manufactured. The EMI is real.',
    },
    {
      n: 37,
      kind: 'cards',
      extension: true,
      title: 'The friend who upgraded',
      eyebrow: 'Beyond the deck · Wants vs needs',
      lead: "Most upgrades don't start with a broken phone. They start with someone else's new one.",
      items: [
        {
          title: 'The unboxing',
          body: 'A new phone lands in the group chat and suddenly yours feels old — though it works exactly as it did yesterday.',
        },
        {
          title: 'Showing off is a feed too',
          body: 'Nobody posts the EMI statement. You see the phone, never the repayments.',
        },
        {
          title: 'Borrowing to belong',
          body: 'A ₹1 lakh phone on a 12-month EMI buys a year of status and a year of repayments.',
        },
        {
          title: "Be the friend who doesn't",
          body: 'One person happy with a three-year-old phone gives the whole group permission to stop.',
        },
      ],
    },
    {
      n: 38,
      kind: 'stats',
      extension: true,
      title: 'Paying for 100%, using 5%',
      eyebrow: 'Beyond the deck · Wants vs needs',
      lead: 'A top-end phone sells hundreds of features. Most days you use a handful: calls, WhatsApp, UPI, camera, maps.',
      stats: [
        { value: '~5%', label: 'of features most people use on most days' },
        { value: '~95%', label: 'paid for, and rarely or never opened' },
        {
          value: '₹15,000–₹25,000',
          label: 'where a mid-range phone already does calls, UPI, camera, maps and video well',
        },
        { value: '3–4 years', label: 'how long a phone can last with a battery change' },
      ],
      note: 'These are illustrative, not a measured study. Check your own phone: Settings → Apps shows how many apps you have never opened.',
      closing: 'Pay for what you use. The rest is an expensive box.',
    },
    {
      n: 39,
      kind: 'stats',
      extension: true,
      title: 'The real cost, not just the hours',
      eyebrow: 'Beyond the deck',
      lead: "Time isn't the only thing that goes. Money goes too, in ways most families never add up. Slides 36–38 showed where the wanting comes from; this is what it costs.",
      stats: [
        {
          value: '₹7,000',
          label: 'a phone, worked out per year (a ₹14,000 phone, replaced every 2 years)',
        },
        { value: '₹3,000', label: 'mobile data and recharge, per person, per year' },
        { value: '₹4,000', label: 'DTH / cable plus one or two OTT subscriptions, per year' },
        {
          value: '₹12,000–₹20,000',
          label: 'unwanted consumerism spend, per adult, per year — see below',
        },
      ],
      box: {
        title: "What counts as 'unwanted consumerism spend'?",
        items: [
          'A pricier phone bought because of an EMI push or an ad, not because it was needed',
          'Ten-minute delivery fees paid again and again, for things a five-minute walk would have got',
          "Extra items added to a cart just to cross the 'free delivery above ₹X' line",
          'OTT or app subscriptions still being paid for and barely used',
        ],
      },
      note: 'These figures are illustrative planning estimates, not a cited survey — round numbers to think with, not to quote. Work out your own from a bank statement.',
      closing:
        'Add it up for one adult: roughly ₹26,000–₹34,000 a year. Some of it is necessary. Most of it was never actually decided on.',
    },
    {
      n: 40,
      kind: 'cards',
      extension: true,
      title: 'Cutting this for a joint family of ten',
      eyebrow: 'Beyond the deck',
      lead: 'One roof, three generations, ten people — two parents, two sons, two daughters-in-law, four grandchildren. The same rules save the most right here.',
      items: [
        {
          title: 'One data plan, not six',
          body: 'One home WiFi connection covers everyone indoors. Only the people who actually step out for work need their own mobile data pack.',
        },
        {
          title: 'One OTT login, not four',
          body: 'Netflix, Hotstar and most apps allow several profiles on one family plan. Ten people paying separately for the same shows is the easiest cut there is.',
        },
        {
          title: 'One weekly order, not ten small ones',
          body: "A single planned grocery run for the whole house beats ten separate ten-minute orders — and it ends the 'add ₹49 more for free delivery' trap for good.",
        },
        {
          title: 'Phones handed down, not bought new',
          body: "Four grandchildren don't need four new phones. A phone one cousin has outgrown is still a good first phone for the next.",
        },
        {
          title: 'One shared budget line',
          body: 'Add "phone and shopping" as its own line to the family budget from slide 18. Ten people seeing the real number changes behaviour faster than any lecture.',
        },
        {
          title: 'A family data-sharing plan',
          body: 'Indian telecom operators sell family or postpaid plans that share data across SIMs — usually cheaper than five separate prepaid recharges.',
        },
      ],
      closing:
        "None of this is about spending nothing. It's about ten people spending on purpose, together — the same Delay and Displace from slide 25, just with money instead of minutes.",
    },
    {
      n: 41,
      kind: 'rows',
      extension: true,
      title: '8 things your phone can silently take away',
      eyebrow: 'Beyond the deck',
      lead: "Screen time is only the number your phone shows you. These are the ones it doesn't.",
      sources:
        'Sources: AASM and Sleep Research Society consensus statement (2015), adults need 7 or more hours of sleep a night; Stothart, Mitchum and Yehnert, "The attentional cost of receiving a cell phone notification", Journal of Experimental Psychology: Human Perception and Performance (2015), notifications alone, even unanswered, can pull attention off a task — both checked Sep 2026.',
      headers: { from: 'What it can quietly take', to: 'What you could get back' },
      rows: [
        {
          label: 'Time',
          from: 'Hours that slip away in "just five minutes"',
          to: 'Hours you decide on, for things you chose',
        },
        {
          label: 'Mind',
          from: 'Attention, concentration, memory, deep thinking, patience',
          to: 'The ability to stay with one hard thing until it gives',
        },
        {
          label: 'Health',
          from: 'Sleep, movement, eye comfort, energy, steady routines',
          to: "A full night's sleep and a body that gets used every day",
        },
        {
          label: 'Relationships',
          from: 'Family time, friendships, real conversation, showing up for your community',
          to: 'People in the room, not just on the screen',
        },
        {
          label: 'Money',
          from: "Impulse buys, forgotten subscriptions, EMIs on things you didn't need (slides 38–40)",
          to: 'Money spent on purpose',
        },
        {
          label: 'Income',
          from: 'Earning time lost to scrolling, work left half-done',
          to: 'Hours that build a skill, a side income, a better job',
        },
        {
          label: 'Opportunities',
          from: 'Courses, internships, jobs, business leads, people you never met',
          to: 'Doors you actually walk through',
        },
        {
          label: 'Life',
          from: "Nature, reading, reflection, making things, finding what you're for",
          to: 'A life you remember, not a feed you forget',
        },
      ],
      closing:
        "Overuse doesn't just use up screen time. It can use up time, mind, health, relationships, money, income, opportunities, and in the end, life itself.",
    },
    {
      n: 42,
      kind: 'stats',
      extension: true,
      title: '730 hours: what one year of evenings could become',
      eyebrow: 'Beyond the deck',
      lead: "Two hours of scrolling every evening, for one year: 2 × 365 = 730 hours. That's about 18 full working weeks.",
      stats: [
        { value: '2 hours', label: 'one evening of scrolling' },
        { value: '730 hours', label: 'the same two hours, every day for a year' },
        { value: '~18 weeks', label: 'of full-time, 40-hour work' },
      ],
      box: {
        title: 'What 730 hours could have been',
        items: [
          'Learning one valuable skill properly',
          'Building a portfolio people can see',
          'An internship',
          'Starting a small business',
          'Reading around 50 books, at roughly 14 hours a book',
          'Exercising most days',
          'Time with family',
          'Volunteering',
          'Making something',
          'Finding a vocation',
        ],
      },
      callouts: [
        "Money loss: money that goes out when it didn't need to.",
        "Income loss: money you could have earned but didn't, because the time and attention went elsewhere.",
        'Opportunity loss is wider still: the internship, the lead, the person who would have changed things.',
      ],
      note: 'Illustrative arithmetic, not a survey. Check your own number: Digital Wellbeing (Android) or Screen Time (iPhone).',
      closing: 'An opportunity lost may never appear again.',
    },
    {
      n: 43,
      kind: 'actions',
      extension: true,
      title: 'Before the next phone: a five-question check',
      eyebrow: 'Beyond the deck · Act',
      lead: 'Ask these before you pay, not after.',
      caution: "If question 1 has no answer, you don't need a new phone yet.",
      items: [
        "What can't my phone do that I need every week?",
        'Would a ₹2,000 battery replacement fix it?',
        "Did the wanting start with an ad, or with a friend's new phone?",
        'Can I pay in full, or am I taking an EMI on something that loses value?',
        'Wait 30 days. Still want it?',
      ],
    },
    {
      n: 44,
      kind: 'ladder',
      extension: true,
      title: "It doesn't stop at you",
      eyebrow: 'Beyond the deck',
      lead: "A smart phone and a smart TV, used with intent, don't stay a private fix.",
      steps: [
        {
          label: 'Smart Phone + Smart TV',
          text: "Tools. Not the enemy — what matters is who's driving. Everything in this talk starts here.",
        },
        {
          label: 'Smart Human',
          text: 'You, from slide 2 onward: Delay, Displace, one offline hour, one thing made.',
        },
        {
          label: 'Smart Family',
          text: 'The household operating system (slide 23) — one phone-free hour, together, not policed.',
        },
        {
          label: 'Smart Community',
          text: "Mohityanche Vadgaon didn't do this alone — a whole village agreed, together (slide 14).",
        },
        {
          label: 'Smart Village / Smart City',
          text: 'One village became the model others copied. SevaPremi exists to help the next one find each other.',
        },
      ],
      closing:
        "Smart doesn't start with the device. It starts with the human holding it — and it doesn't have to stop there.",
    },
  ],

  share: {
    title: 'Pass it on',
    lead: 'Send it to three adults — a friend, a parent, a colleague.',
    whatsappText: "Pocket Superpower — is the phone yours, or are you the phone's?",
    whatsappLabel: 'Share on WhatsApp',
    copyLabel: 'Copy link',
    copiedLabel: 'Link copied',
    qrTitle: 'Put it on the noticeboard',
    qrLead: "Screenshot this QR and print it for a society, office or parents' noticeboard.",
    qrAlt: 'QR code that opens the Pocket Superpower page in English.',
  },
} satisfies DeckPage;
