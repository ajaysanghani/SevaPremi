/**
 * P4.17 participation facets for the 30 marketplace blueprints.
 *
 * Split out of marketplace-demo.ts on purpose: this is ~100 authored sections
 * that change on a completely different cadence to the blueprint definitions,
 * and inlining it would triple an already-long file.
 *
 * SHAPE: slug → section_key → { v, intro, rows }. Authors write ROWS, never
 * markdown — `body_md` is generated from them by `facetRowsToMarkdown()` at
 * seed time, so the prose a reader sees and the data the in-page lens filters
 * cannot drift apart. The grouping axis comes from FACET_GROUPING_BY_SECTION.
 *
 * Every payload is validated against `blueprintFacetRowsV1` before insert, and
 * the invariants the house style depends on (every age band and every
 * settlement band covered, at least two "Avoid" rows per technology section, no
 * row reused verbatim between blueprints) are asserted in
 * src/__tests__/marketplace-demo-facets.test.ts rather than trusted.
 */

import type { BlueprintFacetRowsV1, FacetedSectionKey } from '@sevapremi/validators';

export const MARKETPLACE_FACETS: Record<
  string,
  Partial<Record<FacetedSectionKey, BlueprintFacetRowsV1>>
> = {
  // ---- batch 1 ----

  'community-water-atm': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The plant is the same box everywhere. What changes is who owns the land, who competes with you on price, and whether the power holds long enough to fill a can.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'The competition is not a tanker, it is a ₹20 branded can delivered to the door. Compete on walking distance and published test results, not price alone. Land is the binding constraint — a corporation park corner, a ward office compound or an RWA gate takes months of written permission, so start that file before ordering anything.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Slum and resettlement colonies are the real demand, but the plot may be contested and the connection unmetered. Get the ULB’s written site permission and a legal power connection first — an unmetered kiosk is shut down on the first complaint, and the committee carries the blame.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Peri-urban belts where piped supply is promised but two years away are the sweet spot. Say plainly at the first meeting that this kiosk is the bridge, not a replacement — a committee that thinks it is competing with the municipality will not hand over cleanly when the pipe arrives.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'A single 1,000 LPH unit can serve a whole mohalla, so sell in bulk to schools, the anganwadi and tea stalls at a concessional rate — institutional offtake is what gets you to O&M breakeven by month six instead of month twelve.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Route everything through the VWSC under Jal Jeevan Mission — it already has the mandate, the account and the panchayat’s backing, so do not create a parallel committee. Where the ground has fluoride or arsenic, get the state PHED lab report before choosing RO over a cheaper filtration route.',
        },
        {
          settlements: ['village'],
          text: 'Power is the real risk, not demand. Eight hours of three-phase supply means the plant fills tanks in the morning and dispenses all day, so size storage for a full day and budget for a solar-plus-battery option. A ₹5 can is also often too much here — a ₹2–3 tariff with a panchayat top-up is the honest number.',
        },
        {
          settlements: ['village'],
          text: 'Where houses are scattered, the kiosk fails on carrying distance, not price. Either site it at the school-anganwadi-panchayat cluster where people already come daily, or budget a cycle-cart delivery round rather than pretending a kilometre walk with 20 litres is realistic.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'A kiosk is not just a machine — it is a survey, a register, a monthly test, a set of accounts and a notice board. Every one of those is a real job, and they do not all need an adult.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Carry the household can with an adult once the routine is set — a 20-litre can is too heavy for a child alone, so use a 10-litre one and make the walk the shared part',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Run the kiosk notice board: pin up the month’s test result, draw the "litres sold" chart, keep it current. A ten-year-old with a duster does this better than a busy treasurer',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Take the "safe water" message home from the school eco-club — children carry a household habit change further than any pamphlet, and they will nag about the tanker',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the 150–300 household demand survey on a phone form or paper — it is two weekends of work, it doubles as the first conversation with every future customer, and it anchors the tariff in a real number',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Train as one of the two paid operators. It is a steady local wage with a real skill attached — TDS metering, membrane care, UPI reconciliation — and it is the single job the kiosk cannot run without',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Own the monthly field-kit water test and post the result the same day. Never bury a failed test — a hidden bad result destroys the trust that took a year to build',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Reconcile the UPI ledger against the coin box each week and hand the treasurer a one-page sheet; leakage is caught in weeks, not at the annual audit',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Take a committee seat — president, treasurer, or the seat that owns nothing but the AMC and the fault log. Aim for at least half women, since they are the daily users and will notice a drop in pressure before anyone else',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Switch the household off tankers for one month and compare the bill honestly. Two cans a day at tanker rates is ₹300–600 a month; at ₹5 a can it is under ₹200, and that arithmetic converts neighbours',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'As panchayat or ward staff, issue the site permission in writing and route the Finance Commission water-and-sanitation tied grant to the capex — that one signature is usually the whole bottleneck',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the AMC and the membrane reserve for three years, not the inauguration. Safe drinking water is already a Schedule VII head, and a plant with a dead membrane is worse than no plant',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Sit the kiosk’s quiet hours as the attending presence. The plant needs someone there, not someone strong, and a retired person can hold a fixed daily slot that a wage-earner cannot',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Chair the monthly accounts review. Standing in the locality is exactly what stops a committee from quietly spending the repair reserve, and elders have it',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Ask for the doorstep delivery round if you cannot carry a can — say it out loud at the open meeting. A tariff design that assumes everybody can walk 300 metres with 20 kilos quietly excludes the people who need clean water most',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'The kiosk must still work in year seven, when the vendor’s salesman has changed jobs and the grant is long spent. Every choice below is judged on that, not on the brochure.',
      rows: [
        {
          text: '**A field water-testing kit (₹1,500–₹4,000)** — TDS meter plus an H2S vial bacteriological kit. Read by a trained teenager in twenty minutes, no lab, no internet. This is the single instrument that keeps the kiosk honest',
        },
        {
          text: '**A paper fault log and a paper cash book** — kept at the kiosk, filled by the operator, readable by anyone who walks up. Paper survives a phone being lost, an operator quitting and a WhatsApp group being deleted',
        },
        {
          text: '**Coin-and-UPI dispensing (₹15,000–₹35,000)** — takes both, so nobody without a smartphone is locked out of drinking water. Insist the coin mechanism works standalone when the network drops, or the kiosk shuts every time BSNL does',
        },
        {
          text: '**The notice board** — no device at all. A month’s test result, litres sold and the account summary chalked on a board converts sceptics faster than any dashboard, because everyone can audit it while queueing',
        },
        {
          text: '**A ₹6,000 Android with a Google Form or ODK Collect** — the demand survey and the monthly reading entry, working offline and syncing later. Free, exportable, and it keeps working if the person who set it up leaves',
        },
        {
          text: '**Solar-plus-battery for the pump and UV (₹60,000–₹1.5 lakh)** — where three-phase supply is under 8 hours. Cheaper over five years than a diesel genset and it does not need a fuel line nobody budgeted for',
          settlements: ['town', 'village'],
        },
        {
          text: '**Avoid a vendor’s proprietary cloud dashboard and RFID smart cards.** The card locks buyers into one supplier, the dashboard dies the day the subscription lapses, and you have handed over the sales data that proves your own kiosk works. Take the data export in writing before you sign',
        },
        {
          text: '**Avoid the "free plant, we keep the revenue" operator model.** A company installs at no cost and runs the tariff — and the community owns nothing, sets no price and cannot see the accounts. This is a vending franchise wearing a committee’s clothes; if the surplus does not reach a community bank account, walk away',
        },
        {
          text: '**Avoid oversized RO where the raw water does not need it.** RO recovery is rarely above 50–60%, so you throw away half the water and pay for membranes forever. Where the PHED report shows only bacteriological risk, UV plus sediment filtration costs a third as much and wastes nothing',
        },
      ],
    },
  },

  'ward-waste-segregation': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The two-bin idea is universal. Who collects, where the dry stream is sold and whether the wet stream has anywhere to go changes completely with the size of the place.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'The chain already exists — a formal ULB contractor, a dry-waste collection centre, an established kabadiwala trade — so the work is enforcement and rate-negotiation, not building. Get the ward councillor to change the truck schedule; a two-stream household feeding a single mixed truck kills the habit in a fortnight and it never comes back.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'High-rises are the easy win and the misleading one: an RWA can mandate segregation and fine defaulters in a month. The same ward’s informal settlement has no bin, no doorstep collection and a different set of shops. Do not report the tower’s numbers as the ward’s.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Waste-picker cooperatives already work these wards informally and know every lane. Bring them in as the paid crew with ID cards and gloves rather than displacing them — a "modernised" system that cuts out the people who were already sorting your dry waste is a step backwards dressed as reform.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'The dry stream has value but no buyer within reach — a single scrap dealer sets the price and takes only PET and cardboard. Aggregate across three or four wards to get a truckload worth a recycler’s trip, and expect low-value plastic to have no market at all. Say that plainly rather than promising it.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Wet waste mostly never enters the stream — it goes to cattle, the backyard pit or the compost heap already. The actual problem is multilayer plastic, sachets and glass with nowhere to go. Target the dry stream and a monthly plastic collection to the SWM shed, not a wet-waste campaign that solves an imaginary problem.',
        },
        {
          settlements: ['village'],
          text: 'Run it through the gram panchayat’s SBM-Grameen segregation shed and the Swachhta Karmi where one exists. A cycle-cart or an e-rickshaw on alternate days covers 200 households; a compactor truck bought on a grant will sit unused because there is no fuel line in the panchayat budget.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Segregation is a household habit, and households contain everybody. The rule that matters throughout: children sort clean dry recyclables only, never mixed waste, never at a dump site, never without gloves.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Be the household’s bin monitor — the one who says "that goes in the green one". Children enforce a new rule on adults with a persistence that no volunteer can match, and it is the single most reliable habit-setter in this blueprint',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Run the school eco-club’s dry-waste drive: clean paper, cartons and PET bottles only, sorted in the school yard with gloves on. Never at a black spot, never mixed waste, never near the truck',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Paint the lane scorecard and the bin labels. Pictures beat text for a mixed-literacy lane, and a child’s painted bin does not get moved or stolen',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Walk with the crew for the first two weeks and hand mixed bags back politely. This is the highest-leverage two weeks in the blueprint and it is uncomfortable work — it takes someone with energy and no history with the household',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Map the ward: households, shops, collection timings and every black spot, on a phone with a photo and a pin. Two weekends of walking gives the councillor something they cannot argue with',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Negotiate the downstream — call scrap dealers, get per-kilo rates for PET, cardboard, metal and glass in writing, and find the composting site. Fix this before a single household is asked to segregate',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Keep the lane-wise scorecard honestly, including the lanes that are failing. A scorecard that only shows winners stops being read by month three',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Keep two bins and never hand over a mixed bag, including on the day you are late for work. The crew reads your household as the lane’s norm, and one household backsliding gives four others permission',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Take the sanitary inspector and ward councillor meeting. The truck schedule and the crew roster are theirs to change, and no amount of door-to-door work substitutes for that one administrative decision',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Formalise the waste-pickers already working the ward — ID cards, gloves, boots, tetanus shots and a fair per-kilo rate. They are doing this labour unpaid and unprotected right now; that is the uncomfortable baseline',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the crew’s safety gear and the e-rickshaw, and then fund the recurring gloves and boots for three years. Gear is consumable; a one-time kit is a photograph, not a supply',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Do the doorstep explaining. An elder at the door gets a hearing that a college volunteer does not, and the conversation is the intervention — banners are not',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Sit as the lane’s quiet witness to whether the crew actually comes at the stated time. Crew no-shows are the commonest cause of collapse and the least reported, because nobody is home at 7am except you',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Teach the household composting and reuse practices that predate the plastic era. The wet-waste stream half your ward is arguing about was handled at home within living memory',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Waste tech attracts more vendor nonsense than any other municipal service. The test: does it survive the crew changing, the app being uninstalled and the grant ending?',
      rows: [
        {
          text: '**Two colour-coded household bins (₹150–₹400 a set)** — green for wet, blue for dry. Subsidise them, do not gift them; a household that paid ₹100 uses the bin, and one that got it free stores rice in it',
        },
        {
          text: '**The lane scorecard on a wall** — no device at all. Percentage of households segregating, chalked per lane, updated weekly. Public and comparative beats private and precise, because the neighbouring lane reads it too',
        },
        {
          text: '**A ₹6,000 Android with ODK Collect or KoBoToolbox** — free, offline-first, syncs when there is signal. The ward map, the black-spot photo log and the weekly lane count all fit here, and the data exports to a spreadsheet you keep',
        },
        {
          text: '**A ₹1,200 spring weighing scale** — weigh the dry waste sold and the wet waste sent to compost. Kilos are the only number that survives an argument with the ULB about whether the ward improved',
        },
        {
          text: '**A two-compartment cycle cart or e-rickshaw (₹25,000–₹1.8 lakh)** — the cart works to about 150 households, the e-rickshaw to 500. Buy the smaller one and prove the route before anyone funds the bigger one',
        },
        {
          text: '**Crew safety gear (₹1,500 per person per year)** — gloves, boots, pickers, tetanus and a hepatitis B course. This is not optional equipment; sending an unprotected crew into mixed waste is the ethical failure at the centre of most segregation drives',
        },
        {
          text: '**Avoid the "smart bin" with an RFID tag, a fill sensor and a monthly cloud fee.** It costs ten times a plain bin, it needs a network to report, and it dies the day the pilot budget ends. The problem in your ward is a mixed truck, and no sensor fixes a truck',
        },
        {
          text: '**Avoid the gamified citizen-reporting app that harvests location and photos.** Households get points for uploading their bin; a private company gets a geotagged map of your ward and its residents. The councillor already has a WhatsApp number, and the ULB grievance line is 1800-xxx on the receipt — use those',
        },
        {
          text: '**Avoid the waste-to-energy or plasma pitch for a single ward.** It needs high-calorific mixed waste to run, which means it structurally competes with the segregation you are building. A ward-scale unit will sit idle; the vendor still gets paid',
        },
      ],
    },
  },

  'school-sanitation-upgrade': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'Swachh Vidyalaya norms are national. Whether the block fails on water, on the cleaner’s wage or on there being no cleaner at all depends entirely on where the school is.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Corporation schools have high enrolment on a small plot, so the binding constraint is seats per child, not construction quality. Ratios of one seat to eighty are common. The realistic fix is repairing every locked and dead seat before proposing a new block — and a staggered break timetable so 900 children are not queuing in the same ten minutes.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Water and a paid cleaner are usually budgeted; the failure is that the block is locked between inspections to keep it looking clean. Ask for the daily open-check log, not a tour. A tour always shows a working toilet.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Municipal and aided schools have the composite grant but often no one who knows it can legally be spent on sanitation repair and consumables. Half this blueprint is telling the headteacher what they are already allowed to do, and getting the SMC to minute it.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'The block was built under a scheme and failed within two years on water. A tank plus piping to every cistern costs a fraction of the new block being requested and rescues most of these. Money goes to water first, then repair, then construction — in that order, with no exceptions.',
        },
        {
          settlements: ['town', 'village'],
          text: 'The unpaid cleaner is the whole problem. A block cleaned by the children or by a teacher for free will be a locked block by the second term. Fix the wage in the SMC budget with a named source — composite grant or panchayat 15th Finance Commission funds — before any civil work begins.',
        },
        {
          settlements: ['village'],
          text: 'Water is seasonal, so size the tank for the driest month and add the school roof to a recharge plan. Where children walk kilometres to reach school, the toilet is the only one many of them will use all day — and the girls’ block having a working inside latch is what decides whether an adolescent girl stays enrolled.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Students run the daily check, adults run the money. That division is deliberate — the checklist is a real job children do well, and cleaning is paid labour that must never be pushed onto them.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Sit on the student WASH cabinet with a badge and a daily checklist: is there water, is there soap, do the latches work, are the bins covered. Report it in morning assembly — a public daily number is what stops a block being quietly relocked',
        },
        {
          ages: ['kids'],
          actor: 'individual',
          text: 'Wash hands with soap before the midday meal, every day, in the supervised line. This is the routine the whole handwashing station exists for and it is the children who make it habit or ornament',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Tell a parent when the toilet has been locked or dry for a week. Children under-report this because they assume it is normal, and a parent at the SMC meeting is the fastest route to a repair',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Senior students run the audit alongside the headteacher: count functional seats against enrolment, photograph every door, latch and tap, and mark which blocks have water. It is a school project that produces a costed plan',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Older girls anchor the MHM shelf with a woman teacher — stock, bins, and telling a younger girl matter-of-factly what to do. Peer explanation removes shame in a way that an adult’s assembly speech does not',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Alumni: fund and fit the small visible things — mirrors, buckets, latches, a light bulb. They cost a few thousand rupees and they are what makes a block feel cared for rather than tolerated',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'As SMC chair, name the cleaner’s wage line and its source in the minutes before works start. No budget line, no construction — that rule is the difference between this blueprint and every failed toilet in the district',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Come to the SMC meeting and ask three questions: is there water at the block today, who was paid to clean it this month, and does the girls’ unit lock from inside. Parental attendance is the school’s only real accountability mechanism',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'As the headteacher or BEO, use the composite school grant for sanitation repair and consumables — it is a permitted head and it is chronically underspent. Escalate a repair before it becomes a rebuild',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Train the WASH cabinet and hold the MHM standard, then leave. The failure mode here is an NGO that becomes the cleaning contractor and the school never builds the routine',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund water storage and piping — the least photogenic and most decisive line item. If you fund only a new block with your logo on it, you have built the exact thing that fails within two years',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Retired teachers and headmasters know exactly which grant heads cover sanitation and how to minute it. That institutional knowledge is what unlocks money the school already has',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Sit on the SMC as a village or ward elder and ask for the cleaning log every month. An elder who keeps asking the same question outlasts three headteachers, which is longer than any project',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Retired masons, plumbers and electricians: be the on-call repair person. Most of what kills a block is a broken latch, a dripping cistern or a dead bulb — a week’s delay compounds into a locked block',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Nothing here needs power or a network. The measure of a good choice is whether a plumber in the block can repair it with parts from the local hardware shop.',
      rows: [
        {
          text: '**A water storage tank and piping (₹15,000–₹40,000)** — the highest-return line item in the whole blueprint. It rescues most "failed" blocks for a tenth of what a new one costs, and it is the item CSR is least likely to volunteer for',
        },
        {
          text: '**A group handwashing trough, 6–10 taps (₹20,000–₹50,000)** — masonry and standard taps, built by a local mason. Sited by the midday-meal line so handwashing is a supervised queue, not a poster',
        },
        {
          text: '**The daily checklist on a clipboard** — no device at all. Water, soap, latches, bins, signed by a student, read out in assembly. A clipboard on a nail has outlived every school WASH app ever piloted',
        },
        {
          text: '**Standard latches, doors and cisterns from the local hardware shop (₹300–₹2,000 each)** — deliberately boring. Anything the town plumber cannot source in an afternoon becomes a permanently broken fixture',
        },
        {
          text: '**A ₹6,000 shared Android for the photo audit** — before-and-after shots of every seat, stored on the phone and printed for the SMC file. The photographs are what stop a snag list being quietly closed',
        },
        {
          text: '**Covered bins plus a collection tie-up for MHM waste (₹2,000 plus monthly)** — lower-tech and safer than an incinerator, which is routinely installed, never trained on, and then feared and abandoned. Choose the bin route unless staff are genuinely trained',
        },
        {
          text: '**A ramp and grab rails on one seat (₹8,000–₹20,000)** — a child with a disability currently has no facility at all, which is the plainest exclusion in the school. This is cheap and it is almost always skipped',
        },
        {
          text: '**Avoid the sensor-tap, automatic-flush or electronic-dispenser upgrade.** They need power, a network and a proprietary part, and the first dead sensor closes the seat permanently. A tap that a nine-year-old can turn is the correct technology',
        },
        {
          text: '**Avoid the app-based "smart WASH monitoring" dashboard sold with the block.** It reports uptime to a donor, not water to a child, it costs a subscription the school cannot renew, and it puts photographs of children’s facilities on someone else’s server. The clipboard costs ₹40',
        },
        {
          text: '**Avoid accepting a new block when the money would fix water in four existing ones.** The donor prefers the ribbon and the plaque; the school needs the tank. Say this out loud in the meeting, because nobody else will',
        },
      ],
    },
  },

  'lake-rejuvenation': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'Every lake dies the same way — inflow, silt, encroachment. Who owns it, who is dumping into it and whether anyone will fund a diversion line changes with the size of the city around it.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Land value is the real threat, not sewage. A shrinking lake becomes a "vacant" plot within a decade, so establishing visible custody — signage, planting, a monthly boundary walk with photographs — matters as much as the water quality work. Custodianship is split across corporation, revenue and tank departments; find out in writing who owns it before spending a rupee.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Storm drains carry sewage from unsewered fringe settlements, and this is the make-or-break step. Interim screens and silt traps buy time; only a diversion into the sewer network fixes it, and that is a ULB works budget in lakhs. The citizen job is the baseline map and the pressure, not the pipe.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'The lake is often still remembered as a working waterbody — washing, fishing, cattle — by people over fifty. Recruit them, because they know where the inlets were before the drains were laid, and that knowledge beats any survey you can commission.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Custodianship usually sits with the revenue or irrigation department rather than the municipality, so the MoU takes longer and matters more. Encroachment here is agricultural and incremental — a bund ploughed a metre a year — and it is far harder to name because the encroacher is a neighbour.',
        },
        {
          settlements: ['town', 'village'],
          text: 'The village tank is irrigation infrastructure with a legal user group, not a recreation amenity. Desilting under MGNREGA is the correct route — labour budget, farmer offtake of the silt, panchayat approval — and it costs a fraction of hired machinery. Route it through the gram sabha or it will not hold.',
        },
        {
          settlements: ['village'],
          text: 'Tested silt is worth real money to farmers as field topsoil, which can halve or eliminate your disposal cost — but test it first, because silt from a sewage-fed tank carries heavy metals onto a food crop. Say no to the free offtake if the report is bad, however unpopular that is.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'The lasting work here is monitoring, not cleanup drives — and monitoring suits a schoolchild and a retired walker better than it suits a busy adult. Nobody under eighteen goes into the water or near the machinery.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Own the monthly bird count with the school eco-club — a checklist, a pair of binoculars and an hour from the bund. It is the clearest evidence a lake is recovering, and it is genuinely a child’s job done well',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Grow and plant native saplings on the bund on planting days. From the bank only, never in the water, never near the excavator — and the sapling with a child’s name on it is the one that gets watered',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Walk the boundary with a parent and photograph any new dumping. Children notice a changed edge that adults walk past every morning',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Build the baseline map: walk the full boundary, pin every inlet, outfall, dumping point and encroachment, and pull old satellite imagery for the seasonal spread. This map is what moves the lake up the ULB’s priority list — nothing else does',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run monthly water tests at three or four points and log them without editing. A twelve-month trend line, published, is the instrument that forces action on a sewage inlet',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'File the RTI on the lake’s survey number, custodian department and sanctioned works. Encroachment cases are won on records, not on outrage, and this is a weekend of work',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Captain a cleanup drive — but cap them at two. Repeat drives feel productive and change nothing while the inlets run; move your own energy to monitoring afterwards',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Convene the lake-watch group and hold the MoU with the custodian body: citizens monitor and maintain edges, the authority owns structural works. Without that document the group has no standing when a wall goes up',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'As the ULB assistant engineer, scope and budget the sewage diversion. Everything the citizens do is preparation for this one decision, and no amount of volunteer labour substitutes for it',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Read the desilting and diversion plans before anyone signs, ideally with a hydrogeologist. Unapproved earthwork can legally undo the entire revival and put the group on the wrong side of a stop-work order',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the unglamorous recurring line — test kits, saplings, signage and the watch group’s running costs for three years. Do not fund earthwork without the custodian’s written approval, whatever the timeline pressure',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Morning walkers are the lake’s permanent sentinels. You are there daily at the hour when debris trucks and encroachers move, and you will notice a changed boundary before any survey does',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Remember and record what the lake used to hold — where the inlets ran, how far the water spread in 1975, what fish were in it. That memory is the only baseline that predates the satellite record, and it will not be available in ten years',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Chair the monthly walk audit and hold the ULB relationship. Persistence over years is the actual skill this blueprint needs, and a founder who leaves after the visible win is the commonest cause of collapse',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Almost the entire monitoring stack here costs under ₹10,000 and runs on paper and a cheap phone. Spend the money on inlet works, never on instruments.',
      rows: [
        {
          text: '**A field water-testing kit (₹2,000–₹6,000)** — dissolved oxygen, pH, turbidity and an H2S vial for faecal contamination. Read in twenty minutes with no lab. A twelve-month logged trend is the single most persuasive object in a meeting with the ULB',
        },
        {
          text: '**A ₹6,000 Android with OsmAnd or Organic Maps** — offline mapping for the boundary walk, inlet pins and encroachment photos with GPS in the file. Free, no account, no company holding your encroachment evidence',
        },
        {
          text: '**A paper bird-count checklist and a ₹2,500 pair of binoculars** — the ecology log children run. Species returning is a recovery signal that a water test cannot give you and that a councillor immediately understands',
        },
        {
          text: '**Bhuvan and USGS Earth Explorer imagery** — free public satellite archives going back decades. The historical monsoon spread proves how much lake has been lost, which is the fact every encroachment case turns on',
        },
        {
          text: '**Living memory** — no device at all. An eighty-year-old who washed clothes at the tank knows where the inlets ran before the storm drains were laid. Record it now; that layer of the baseline is disappearing',
        },
        {
          text: '**Inlet screens and silt traps (₹15,000–₹60,000)** — welded mesh in a masonry chamber, cleared by hand before the monsoon. Crude, cheap, immediately effective, and repairable by any local fabricator forever',
        },
        {
          text: '**Native reed beds and edge species (₹10,000–₹40,000)** — the filtration that runs itself. A marked no-mow reed zone does daily work that no installed treatment unit at this budget can match',
        },
        {
          text: '**Avoid the floating aerator, fountain or bioremediation-dosing contract.** They treat the symptom while sewage still flows in, they need power and a service contract forever, and they photograph beautifully. A lake with an ornamental fountain and a live sewage inlet is a more expensive dead lake',
        },
        {
          text: '**Avoid the IoT water-quality buoy on a monthly cloud subscription.** It costs more than five years of field kits, it stops reporting when the SIM lapses or it is stolen, and the readings sit on a vendor’s server you lose access to. Your own logged monthly test is admissible, portable and yours',
        },
        {
          text: '**Avoid the "lake beautification" package — paving, ornamental lawns, a walkway on the bund.** Concrete on the edge kills the recharge and the reed zone that were the point. It is the easiest money to raise and the most common way a revived lake is quietly finished off',
        },
      ],
    },
  },

  'rooftop-solar-commons': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The panel is the same panel everywhere. What differs is who owns the roof, whether the discom will actually net-meter you, and whether the savings can legally be redirected.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Roof space is contested and often already leased for hoardings or telecom towers, so the written permission to use it for twenty-five years is the hard part, not the engineering. Discom net-metering processes are mature here — use that, and use the empanelled vendor list, because a non-empanelled installer will not get your meter approved.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'A corporation school or PHC with high daytime load and its own metered connection is the ideal candidate; a building sharing a meter with three others is not, however good the roof. Check the connection before the roof — this is the commonest reason a well-planned system never gets commissioned.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Municipal buildings often have unpaid or disputed electricity arrears, and a discom will not process net metering against an account in arrears. Settle the account first; discovering this after the panels are on the roof wastes a year.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Vendor depth is the constraint. Two or three installers cover the district and after-sales means a four-hour drive, so weight the 5-year O&M contract and a named local service engineer far above the panel brand. A cheap quote with no service presence is a five-year system, not a twenty-five-year one.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Grid supply is intermittent, so a grid-tied system without storage shuts off exactly when the outage hits — which is what people expected it to solve. Be honest about that at the start, and consider a small battery for the PHC cold chain and the delivery room lights specifically, not for the whole load.',
        },
        {
          settlements: ['village'],
          text: 'Net metering is often slow or effectively unavailable, which changes the economics entirely — size the system to daytime self-consumption and forget export credit. The panchayat hall, the school and the PHC used together give enough daytime load to justify one system; any one of them alone usually does not.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Nobody under eighteen goes on the roof or near the DC side — that rule is absolute. Everything else about this blueprint is arithmetic, paperwork and monthly reading, and those are open to everyone.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Take the monthly generation reading off the inverter display and chalk it on the board next to the electricity bill. From the ground, never the roof. It is a real recurring job and the chart is what makes the savings visible to the whole school',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Use the system as the science lesson it is — sunlight to units to rupees, measured on your own building. A school that generates its own power teaches this better than any textbook diagram',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Switch off the fans and lights in an empty classroom. Load reduction is free and it shrinks the system you need to buy — the cheapest kilowatt is the one nobody uses',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Do the load assessment: twelve months of bills, appliance-by-appliance daytime consumption, and a sizing recommendation. This is a fortnight of spreadsheet work and it is what stops a vendor selling a roof-sized system to a load-light building',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the three-quote comparison on a like-for-like basis — panels, inverter, structure, net-metering liaison and the 5-year O&M, itemised. Vendors quote differently on purpose; normalising the quotes is the whole negotiation',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Train as a solar technician through the Suryamitra programme — panel cleaning, inverter faults and basic diagnostics. Every system in the district needs quarterly cleaning, and that is a local livelihood the vendor currently drives in for',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Chase the net-metering file through the discom. It is the step most projects stall on for months, it is entirely paperwork and follow-up, and one persistent person closes it',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Get the savings redirection agreed in writing before commissioning — which fund the freed money goes to and who signs. Without it the savings vanish into the general budget and nobody can show what solar achieved',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'As the panchayat secretary or headteacher, sign the roof-use permission for the full system life and hold the O&M contract. Also settle the electricity arrears — the discom will not net-meter a disputed account',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the capex plus the 5-year O&M as one line. Panels alone are a decade of slow decline: unwashed panels lose 15–25% output within a year in a dusty district, and nobody budgets a cleaner',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the vendor accountable at year three, when the project is off everyone’s radar and the AMC visits quietly stop. That is when systems die, and it is nobody’s job unless it is written down as somebody’s job',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Retired electricians and discom staff read a quote and a wiring plan better than anyone else available. Ask one to look at the three quotes before a committee signs — an hour of their time saves lakhs',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Keep the twenty-five-year memory. Where the warranty papers are, what the AMC covered, which vendor actually turned up — that file matters more in year eight than in year one, and someone has to be its custodian',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Ask the annual awkward question at the public review: what did we generate, what did we save, and where did that money go. Solar projects fail quietly on the third question',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Solar attracts long contracts and proprietary monitoring. The test is whether an ordinary electrician can service it in year ten and whether you can read your own generation data without a login.',
      rows: [
        {
          text: '**A standard string inverter with a local display (₹25,000–₹80,000)** — reads out kWh on the front panel, no app, no account, no cloud. Anyone can take the monthly reading, and repair parts are available in any district town',
        },
        {
          text: '**The generation-versus-bill board on a wall** — no device at all. Units generated, units billed, rupees saved, chalked monthly. This board is the reason the second and third roofs get funded, so it is not decoration',
        },
        {
          text: '**A 5-year O&M contract with a named local service engineer (₹4,000–₹12,000 a year)** — the line to negotiate hardest and the one to never cut. A system with no service contract is a five-year asset sold as a twenty-five-year one',
        },
        {
          text: '**A ₹500 soft brush and a water line on the roof** — quarterly cleaning is the entire difference between rated and actual output in a dusty district. Trained locally through Suryamitra, this costs almost nothing and recovers 15–25% of lost generation',
        },
        {
          text: '**A ₹6,000 Android for the photo log** — commissioning photos, the meter reading, the warranty papers and the AMC visit record. Backed up to a spreadsheet the institution owns, not to the vendor’s portal',
        },
        {
          text: '**A small battery for the PHC cold chain and delivery-room lights only (₹40,000–₹1.5 lakh)** — targeted at the two loads where an outage is a real harm. Backing up the whole building doubles the cost and is rarely justified',
          settlements: ['town', 'village'],
        },
        {
          text: '**Avoid the "zero-cost" RESCO or lease model unless the exit terms are in writing.** A developer owns the system and sells you power for 25 years; if the tariff escalator outpaces the discom, you are locked into paying more than the grid. Get the buyout schedule and the exit clause before signing anything free',
        },
        {
          text: '**Avoid proprietary cloud monitoring with a per-year subscription.** You should not need a login to see how much power your own roof made. When the subscription lapses or the company pivots, the data and often the remote inverter control go with it — insist on local display and open data export',
        },
        {
          text: '**Avoid oversizing to fill the roof.** A vendor is paid per kilowatt and will happily sell twice your daytime load, especially where net metering is slow or unavailable. Size to consumption, not to area — the excess earns nothing and you paid for all of it',
        },
      ],
    },
  },

  'composting-cooperative': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'Composting is a market problem wearing a waste problem’s clothes. What changes with place size is who buys the finished compost — and whether there is a buyer at all.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Land is the constraint and the buyers are excellent: nurseries, apartment landscaping contractors and terrace gardeners pay ₹15–25 a kilo. A compact in-vessel or GreenCycle-type unit in a park corner fits where bays cannot. Expect a smell complaint within the first month — site it with the RWA’s written agreement, not their verbal one.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Large apartment complexes are legally required to process their own wet waste above a threshold, which makes them a paying client rather than a donor — charge a per-flat monthly processing fee. That contract income is steadier than compost sales and it is what actually pays the SHG.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'The city has a wet-waste facility that half works, so the cooperative competes with a free municipal option. Win on quality and on the truck not turning up — but do not build a business plan that assumes the ULB stays unreliable forever.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Aerobic bays on panchayat or ULB land are the right method — cheap, repairable, no power. Buyers are local nurseries and a handful of farmers, and the volumes are small. Two hundred households is a realistic intake, and honest labelling plus one soil-test report is what gets you the first bulk order.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Say the uncomfortable thing early: most rural wet waste already goes to cattle or a backyard pit, so a cooperative here competes with a free existing practice. It works only where there is a genuine surplus — a market yard, a temple kitchen, a hostel mess, a wedding hall — not from scattered households.',
        },
        {
          settlements: ['village'],
          text: 'Market-yard and mandi waste is the real feedstock: concentrated, segregated by nature, and currently a disposal cost for someone who will pay you to take it. Pair with an FPO or the local farmers who already buy fertiliser, and price against the DAP or urea bag they know rather than against branded city compost.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'This is a livelihood, not a volunteer drive — the SHG members are paid workers and everyone else supports the input and the sale. Children handle finished cured compost and garden beds, never raw intake.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Use finished, cured compost in the school kitchen garden and report back what grew. A visible result in a school bed is the demonstration that converts the first ten household buyers',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Be the household’s wet-waste monitor — no plastic, no sanitary waste, no glass in the green bin. One contaminated bag can spoil a whole batch, and children police this better than adults do',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Design and paint the compost bags and the price board. It is a real product needing a real label, and a bag that looks cared for sells at a better price than one in a plain sack',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Find the buyers before the first drum fills — call nurseries, terrace-garden groups, landscaping contractors and farms, and get per-kilo rates in writing. A cooperative with three tonnes of compost and no buyer list is the standard failure here',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Keep the batch log: intake weight, turning dates, temperature, moisture and output weight. It reads as paperwork and it is actually quality control — an unlogged operation cannot diagnose why batch seven went sour',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the sales channel — a WhatsApp catalogue, delivery on a cycle, and collections. Two hours a week, and it is the difference between compost that sells and compost that piles up behind the bays',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Man the intake gate for the first month and refuse mixed loads politely but every single time. The gate discipline set in the first four weeks decides the product quality for the next two years',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Join the SHG as a paid operator: intake weighing, turning schedule, moisture and carbon-nitrogen balance, sieving and bagging. This is skilled work — a badly run heap is anaerobic, smelly and worthless',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Segregate at home properly and buy the compost back. A household that buys the output of its own kitchen waste closes the loop visibly, and that story sells to the next lane',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Fund the working capital gap — the SHG earns nothing for the first ninety days while the first batch cures, and that gap is where most cooperatives quietly die. A revolving fund, not a grant',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'As the panchayat or ULB, allocate the land and add the cooperative to the SBM wet-waste processing route. Buying compost for public parks and avenue plantations is the anchor order that makes the whole thing bankable',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Buy the compost for your campus landscaping on an annual contract. A purchase order is worth more to this cooperative than a donation, and it does not distort the business the way a grant does',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Be the first bulk customers. Retired gardeners and terrace growers know good compost from bad by smell and texture, and their word to a nursery owner is the credibility a soil report cannot buy',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Teach the method. Pit composting, cattle-dung layering and the seasonal timing were routine household knowledge two generations ago, and most of what a paid consultant will charge to teach is already in the village',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Composting is bacteria doing free labour. Almost everything sold to accelerate it is either unnecessary or a subscription — the honest kit here costs under ₹50,000.',
      rows: [
        {
          text: '**Aerobic bays or 200-litre drums (₹8,000–₹40,000)** — masonry bays where there is land, drums where there is not. Built by a local mason from local material, repairable forever, no power, no spare parts from a city',
        },
        {
          text: '**A ₹1,200 spring weighing scale** — weigh every intake and every output. Kilos in versus kilos out is the only honest measure of whether the operation works, and it is what a bulk buyer asks for',
        },
        {
          text: '**A ₹600 compost thermometer and a ₹400 moisture probe** — a heap at 55–65°C is working; below 40°C it has stalled. Two cheap instruments replace the entire diagnostic guesswork that sinks first-year operations',
        },
        {
          text: '**Dry brown material — leaves, sawdust, coir pith, cardboard** — free, and the single commonest reason a heap smells is that there is not enough of it. Line up a leaf supply from the park sweeper before you line up anything else',
        },
        {
          text: '**The paper batch log and a chalk price board** — no device at all. Intake date, weight, turning dates, temperature, output. It is the quality-control system, and it works when the person who owned the phone leaves',
        },
        {
          text: '**One accredited soil-test report (₹500–₹2,000)** — NPK and organic carbon on a finished batch. It costs almost nothing and it is what converts a nursery from a trial bag to a monthly order',
        },
        {
          text: '**A ₹6,000 Android with WhatsApp Business** — a free product catalogue with photos and prices, order messages and a delivery list. No monthly fee, and the customer list stays on the SHG’s own phone',
        },
        {
          text: '**Avoid the automatic electric composting machine sold on a per-tonne service contract.** It processes in 24 hours, needs three-phase power, has a proprietary board that fails in year three, and produces an unstable output that is not really compost. It also removes the labour that was the SHG’s income',
        },
        {
          text: '**Avoid buying bio-culture and accelerator sachets on a recurring basis.** The bacteria are already in cow dung and in your last finished batch — a bucket of mature compost inoculates the next heap for free. A monthly sachet bill turns a profitable operation into a break-even one',
        },
        {
          text: '**Avoid the aggregator app that takes your compost on consignment and sets the price.** They own the buyer relationship, pay after 90 days and drop you when volumes dip. Sell direct at a lower headline price and keep the customer list — that list is the cooperative’s only durable asset',
        },
      ],
    },
  },
  // ---- batch 2 ----

  'streetlight-solarization': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'A dark stretch is a dark stretch everywhere. What changes is who owns the pole, who pays the bill you are about to eliminate, and how far the nearest technician lives.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'The grid mostly works, so the dark spots are specific: service lanes behind markets, the last 200 metres from the station, underpasses, and the approach to a slum resettlement block that was never surveyed. Municipal engineers will tell you the ward is fully lit — walk it at 10pm with women residents and map what the spreadsheet missed.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Panel theft and battery theft are the real failure mode, not monsoon. Specify tamper-proof bolts and lithium units integrated into the housing, and put the pole in a shopkeeper’s line of sight — a chaiwala who closes at midnight is better security than any warranty clause.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Grid supply exists but trips for hours, so solar is a reliability upgrade rather than a first connection. Frame the pitch to the ULB in money: a 30W all-in-one unit removes roughly ₹1,800–₹2,400 a year of metered street lighting per pole, so 20 poles pay back a chunk of the capital in five years.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'One electrician services the whole town and knows nothing about lithium BMS. Insist the vendor trains two local hands during installation and leaves two spare batteries in the ward — otherwise the first dead unit stays dead for a year and takes the project’s reputation with it.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Route the decision through the gram panchayat or ward sabha and get the pole locations into the resolution, not just the count. Otherwise the lights migrate overnight to the sarpanch’s lane and the toilet route stays dark.',
        },
        {
          settlements: ['village'],
          text: 'Grid streetlighting may be absent altogether, so priority is the route to the toilet block, the handpump, the bus point and the school approach — the four places people walk after dark. Check the Gram Panchayat Development Plan and the 15th Finance Commission untied grant before raising a rupee; this is exactly what that money is for.',
        },
        {
          settlements: ['village'],
          text: 'Snake and stray-dog incidents on unlit paths are a bigger stated fear than crime in many villages, and they are the argument that actually moves an ageing gram sabha. Use the real reason people give, not the one that sounds better in a proposal.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'The night walk that decides where lights go is the most important hour in this blueprint, and it needs the people who actually walk after dark — not a committee that drives.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Draw the dark-spot map in daylight: walk the route to school with an adult and mark every pole that has no bulb. A child’s map of "where I do not like walking" is data nobody else collects.',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Count the lights on your lane once a week after dinner from the doorway or balcony and tell the caretaker which one has gone out. Never climb, never touch a pole — reporting is the whole job.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the night walk itself and log GPS points on a free app — 18-to-25s are out latest and know which stretch feels wrong. Pair every walking team so no one surveys alone.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Be the one WhatsApp number for fault reports and keep the warranty sheet — unit ID, install date, vendor contact, date reported, date fixed. A dead light reported in a day is a warranty claim; reported in three months it is a donation to the vendor.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Assist the vendor technician during install and learn the battery swap and the motion-sensor reset. Two trained locals is the difference between a five-year asset and a two-year one.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Get the pole ownership and permission in writing from the ULB or panchayat before a single unit is bought — mounting on a DISCOM pole without a no-objection is how good lights get removed.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Women’s SHG members and late-shift workers rank the stretches. Safety priority is set by whoever is most exposed, not by whoever is loudest at the meeting.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Ward councillor or panchayat secretary: put the light locations into the resolution and tag the 15th FC untied grant or MPLADS line, so replacement batteries in year six are already somebody’s budget.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the units by all means, but fund the year-five battery replacement in the same sanction. Solar streetlight projects across India die at the battery, not at the panel, and a launch photo does not change that.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the vendor to a named local service contact with a mobile number rather than a toll-free helpline, and keep the warranty file where the next set of volunteers can find it.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Adopt a pole. Retired residents are home at dusk and notice a unit that has started dimming early — the first sign of a failing battery, weeks before it goes dark.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Carry the memory of which stretches flooded, which pole fell in the 2019 storm, and where the old grid line runs. Site a ₹12,000 unit in the wrong place once and you will not get to buy the second.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Speak at the gram sabha or RWA meeting. An 70-year-old saying she has stopped going to the temple after dark moves a resolution that a slide deck will not.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'The test: does it keep working when the NGO leaves, can a town electrician service it, and does the data about your lane stay in your lane?',
      rows: [
        {
          text: '**All-in-one solar streetlight, 20–30W LED** — panel, LiFePO4 battery and light in one sealed housing, ₹6,000–₹14,000 a unit installed. No wiring, no separate battery box to steal, and one afternoon per pole. This is the whole hardware decision.',
        },
        {
          text: '**LiFePO4 chemistry, not lead-acid** — costs about 30% more up front and lasts three times as long in Indian heat. A lead-acid unit that dies in year two has cost more than the lithium one you did not buy.',
        },
        {
          text: '**Motion-dim profile** — the unit runs at 30% through the night and jumps to full when someone approaches. Roughly doubles the number of cloudy days the battery survives, and no subscription is involved.',
        },
        {
          text: '**A paper register on the wall of the panchayat office or the shop nearest the pole** — unit ID, location, install date, warranty end. Works with no device at all, survives every phone upgrade, and is the only record that will still exist in year five.',
        },
        {
          text: '**A ₹6,000 Android with the camera and any free offline notes app** — photograph each installed pole with its ID board and the fault when it fails. A dated photo settles a warranty argument; a phone call does not.',
        },
        {
          text: '**OpenStreetMap or a plain WhatsApp location pin** — enough to map dark spots. Free, exportable, and the panchayat keeps the file. Nobody needs a GIS licence to say "this lane is dark".',
        },
        {
          text: '**Avoid IoT-managed "smart" streetlights with a vendor dashboard and an annual SaaS fee.** When the grant ends the subscription lapses, the dashboard dies, and you own poles whose controllers only the vendor can reset. Remote monitoring of 20 lights is a problem you do not have — you have residents.',
        },
        {
          text: '**Avoid centralised solar plants feeding conventional streetlights.** One battery bank means one point of failure, expensive cabling, and a theft target worth lakhs. All-in-one units fail one at a time, which is the failure mode a locality can absorb.',
        },
        {
          text: '**Avoid unbranded imports with no Indian service presence and a warranty card in another language.** The BIS mark and a service contact within 50 km matter more than the wattage on the box. Ask for the address of the person who will come, and call it before you order.',
        },
      ],
    },
  },

  'rainwater-harvesting-cluster': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The hydrology does not change with population; the roofs, the rules and the reason people say yes do.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'RWH is already legally mandatory on most plots above a threshold — Chennai, Bengaluru and Delhi all have rules — and most "compliant" installations are a pipe going nowhere, fitted for the completion certificate. Your first survey is not "who has RWH", it is "whose RWH actually works". Half the cluster is a repair job, not a build.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Apartment associations decide by resolution and pay from the corpus, so the unit of recruitment is the managing committee, not the household. Bring the tanker bill, not the rainfall chart: a society spending ₹40,000 a month on tankers each summer will fund a ₹3 lakh cluster from arithmetic alone.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Independent houses on 30x40 and 40x60 plots, so roofs are 60–120 m² and each structure is small — a ₹15,000–₹25,000 job. The cluster earns its keep through pooled procurement and one crew, which is the entire 20–30% saving.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Defunct borewells are everywhere and nobody has counted them. Each one is a ready-made recharge shaft straight to the depleted zone for about ₹8,000–₹15,000 in filtration and fittings — the highest return per rupee in this blueprint. Find them before you dig anything new.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Rooftops are small and often sloping tin or tile, but the catchment that matters is the ground: check MGNREGA works — farm ponds, check dams, recharge trenches — because the labour is already funded and the panchayat can converge it with your filtration cost.',
        },
        {
          settlements: ['village'],
          text: 'The school, the panchayat bhavan and the temple have the only large flat roofs, so start there — three structures move more water than thirty houses, and they belong to everyone. Route through the gram sabha and Jal Jeevan Mission’s source-sustainability component, which explicitly funds recharge.',
        },
        {
          settlements: ['village'],
          text: 'A village that irrigates from the same aquifer must talk about extraction alongside recharge. Recharging 60,000 litres while a new bore pumps that in a fortnight is not a water plan — say it in the first meeting or it becomes an argument in year two.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Measurement is the ritual that keeps a cluster alive after the excitement dies, and measurement is work almost anyone can do.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Read the rain gauge every morning of the monsoon and write the millimetres in the register. It takes two minutes, it is real data the cluster needs, and it is how a ten-year-old learns that water arrives in a measurable amount.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Chalk the roof-to-pit route on the compound wall in the pre-monsoon week and paint the recharge structure covers so nobody parks a scooter on one. Never near an open pit or a well mouth — every shaft is covered and locked before children come anywhere near it.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Survey the cluster: roof areas from Google Earth measurements verified on foot, every borewell live, dying or defunct, and where stormwater exits. This is the map the whole design rests on and it is a fortnight of legwork.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Be the measurement volunteer: monthly static water level in the three or four reference borewells with a water-level tape, into one shared sheet. Same day each month, same wells, rainfall noted alongside — a level without rainfall next to it proves nothing.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Shadow the hydrogeologist through the design day and write up the reasoning — which roof feeds which structure and why this pit is 1.5m and that one 3m. When the consultant leaves, that note is the cluster’s only technical memory.',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Be your building’s named caretaker: clean the first-flush diverter and silt trap after every major spell. Fifteen minutes, four or five times a monsoon. A clogged filter in August wastes the whole season and nobody notices until October.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Collect the per-building commitment in writing and in cash before procurement. The free-rider conversation happens here or it happens badly later — recharge benefits everyone on the aquifer, which is exactly why the cost has to be pinned down first.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Bring the hydrogeologist and sign off every pit size and borewell conversion. Recharge without filtration puts sewage-contaminated runoff into drinking water — this is the one line in the blueprint where an enthusiastic amateur can cause real harm.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'ULB or panchayat: file the property-tax RWH rebate for every participating building in one batch, and add the cluster’s structures to the Atal Bhujal or district groundwater register so the readings count somewhere official.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the demonstration building and the shared items — the design day, the water-level tape, the rain gauge, the signage — rather than a plaque. The per-building work should stay per-building money; a cluster that pays for itself recruits the next ring.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Tell the cluster where the water used to be. Retired residents remember the year the borewell was drilled, the depth, and which lane flooded before the drain was culverted — that is the baseline no dataset holds.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Hold the pre-monsoon service day: retired people are home on a weekday morning and can walk the whole cluster with a checklist while everyone else is at work. It is the single most-skipped step in the blueprint.',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Read the October chart at the association meeting. A resident who has watched the pump lowered twice in fifteen years saying the level held this year recruits more buildings than a consultant’s slide.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Groundwater work attracts expensive instrumentation. Almost none of it is necessary — the cluster needs a tape, a gauge and a filter that someone can actually clean.',
      rows: [
        {
          text: '**A water-level measuring tape (₹1,500–₹4,000)** — a steel tape with a popper or a simple electric contact meter. One tape serves the whole cluster, lasts a decade, and produces the only number that proves this blueprint worked.',
        },
        {
          text: '**A plastic rain gauge (₹300–₹800)** — mounted on one roof and read daily by whoever will actually do it. Levels without rainfall next to them are unreadable; the IMD district figure is too coarse to explain your cluster.',
        },
        {
          text: '**First-flush diverter, PVC (₹600–₹2,000 per line)** — a vertical pipe that fills with the first dirty rain and diverts it before the clean water passes. Non-negotiable on every single line. The cheap version made from a capped PVC column works as well as the branded one.',
        },
        {
          text: '**A boulder-gravel-sand recharge pit** — no moving parts, nothing to break, cleanable with a spade by anyone. Prefer it over any proprietary filter cartridge whose refills you will be buying forever.',
        },
        {
          text: '**A defunct borewell recharge fitting (₹8,000–₹15,000)** — a filter chamber over an abandoned bore. Highest litres per rupee available, because the shaft is already drilled to the depleted zone. Requires a slotted casing and proper filtration — get this signed off, not improvised.',
        },
        {
          text: '**Paper on a noticeboard** — a hand-drawn cluster map, the monthly level chart and the caretaker roster, in the lobby or the panchayat office. Works with no device at all and is what a new resident reads in year three when everyone who started has moved.',
        },
        {
          text: '**A ₹6,000 Android and the free India-WRIS or CGWB well-level portal** — check what the official observation wells in your block are reporting, for free, before you pay anyone for a groundwater assessment.',
        },
        {
          text: '**Avoid IoT water-level sensors on a per-well annual subscription.** They read what a ₹2,000 tape reads, then stop reading the month the payment lapses, and the historical data lives on the vendor’s server. A volunteer with a tape has never had an outage.',
        },
        {
          text: '**Avoid packaged "RWH systems" with proprietary filter cartridges.** The cartridge is the business model: ₹1,200 a refill, one supplier, and the system silently stops being maintained the year the supplier changes distributors. Boulder, gravel and sand are available in every town.',
        },
        {
          text: '**Avoid consultants selling a geophysical resistivity survey before you have counted your defunct borewells.** The free wins — repairing dead installations and converting abandoned bores — come first. Pay for a survey when you have run out of them, not before.',
        },
      ],
    },
  },

  'public-toilet-caretaker': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The model is a caretaker, a fee and a score. What changes is the footfall the fee has to come from — and below a certain number of daily users, honest arithmetic says the fee cannot carry it.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Footfall is not the constraint — 500+ uses a day at a station or market makes the model comfortably self-funding. The constraint is the contract: someone already holds the ad rights or a pay-and-use licence. Read the existing arrangement before you sign anything, and put fee rights, ad rights and who owns the septic in one MoU.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Include the people who have no alternative at all in the design: homeless residents, night-shift sanitation staff and construction labour. A facility that closes at 9pm and charges ₹5 has quietly excluded exactly the users with the greatest need — set free night hours or a pass, and say so on the board.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Sulabh-style and ULB-built blocks already exist and are mostly dying of unowned maintenance. Taking over a built facility beats building one: the baseline repair — water line, doors, latches, light, ventilation, desludge — is ₹70,000–₹1.5 lakh against ₹15 lakh for new construction.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Roughly 150–250 uses a day at ₹3 is about ₹15,000 a month — enough for one caretaker, tight for a couple. Vendor and auto-driver monthly passes are what close the gap here; sell fifty of them before you set the wage.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Weekly haat or market-day footfall is concentrated into one or two days. Pay the caretaker a monthly retainer with a market-day commission rather than pretending daily collections will be even — a wage that swings with footfall gets abandoned by the third month.',
        },
        {
          settlements: ['village'],
          text: 'A user fee will not fund this. Say it plainly at the start: the panchayat pays the caretaker from the 15th Finance Commission tied sanitation grant, which is exactly what that money is for, and Swachh Bharat Mission-Gramin has an O&M line. The fee model is not universal — pretending otherwise leaves an unpaid caretaker and a locked toilet.',
        },
        {
          settlements: ['village'],
          text: 'Community sanitary complexes usually sit near the school or the bus point. Water supply is the binding constraint, not cleaning — settle the source (piped connection, a dedicated bore, or a 1,000-litre tank with a refill schedule) before hiring anyone, or you have hired someone to apologise.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Sanitation work in India carries caste. Say it out loud in the first meeting: this blueprint pays a caretaker properly and treats the job as skilled service work, and volunteers do audits and accounts, never someone else’s cleaning.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Use the facility and say when it is bad. Children are honest about smell and about a broken latch in a way adults have learnt not to be — a child refusing to go in is a score of two, whatever the audit sheet says.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Paint the handwashing panel and the direction signs at the market entrance. No cleaning, no bins, nothing inside the block — children paint the outside and go home.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the footfall count for the site-selection week: users per hour by gender, at a market, bus stand and park, on a paper tally sheet. This number decides whether the fee model can work at all, and everything downstream rests on it.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Be one of the two rotating auditors — unannounced, monthly, scored on a printed sheet posted on the door the same day. At least one auditor is always a woman, and both are regular users rather than visiting dignitaries.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Set up the UPI QR alongside the cash box and reconcile weekly. Digital collection cuts the leakage argument dead and gives the caretaker a record that protects them when someone claims money went missing.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Negotiate the MoU with the ULB or market association: fee rights, ad rights, desludging schedule, and major repairs staying explicitly on the ULB’s book. Without that last clause, the first septic failure kills the model and blames the caretaker.',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'Take the caretaker job on written terms — hours, duties, pay, and commission above a collection threshold. A resident couple covers both sections properly. This is a job with a wage and a name on the wall, not a favour to the ward.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Supply the caretaker with real PPE — gloves, boots, mask — and insist no one enters a septic tank, ever. Manual scavenging is a criminal offence under the 2013 Act; desludging is a mechanised service the ULB procures, and there is no version of this blueprint where a person goes in.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'ULB: fund the baseline repair from the sanitation budget — it is your asset — and put the desludging on a scheduled contract rather than a complaint-triggered one.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Buy the ad panels or fund the first six months of consumables. Do not fund a new building next to a working one that nobody maintains; the repair-and-attend model is unglamorous and it is what actually changes a facility.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Be the facility supervisor: a weekly walk-through, check the collections were banked, and chase the repair list. It is an hour a week and it is the role that most often goes unfilled.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Insist on the things younger designers forget — a grab bar, a bench in the queue, a ramp, and a western-style seat in at least one cubicle. An elderly user with a knee cannot use a squat pan, and no score sheet catches that.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Sit on the quarterly account review with the ULB. Retired residents have the time and the standing to ask why the ledger does not tally, and the caretaker is safer for their being there.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Every few months someone offers a locality a smart toilet. The things that actually change a facility cost under ₹5,000 and none of them have an app.',
      rows: [
        {
          text: '**A working latch, a hook and a shelf (₹400 a cubicle)** — the cheapest dignity intervention available and the one most often skipped. A door that does not lock is the reason women do not use the facility, and no cleanliness score fixes it.',
        },
        {
          text: '**A printed score sheet on the door** — the audit result, the date, and the auditor’s first name, replaced monthly. Works with no device at all, cannot be quietly edited, and is read by everyone who queues.',
        },
        {
          text: '**A UPI QR sticker (free) beside the cash box** — cuts the leakage argument, creates a record the caretaker can point to, and costs nothing. Keep cash too; not every user has a phone and nobody should be turned away for it.',
        },
        {
          text: '**A paper consumables log in a locked cupboard** — phenyl, brushes, soap, bulbs in, and dated. Ties ad income to a visible spend and makes the quarterly review a five-minute conversation instead of an argument.',
        },
        {
          text: '**Twin-pit design where you are building or rebuilding** — one pit rests while the other fills, the rested pit yields safe manure after two years, and no tanker is needed. Roughly a third the recurring cost of a single-pit septic tank.',
        },
        {
          text: '**A 1,000-litre overhead tank with a float valve (₹8,000–₹15,000)** — buffers the intermittent supply that is the actual reason most facilities fail on any given day. Water first, everything else after.',
        },
        {
          text: '**A ₹6,000 Android for the caretaker** — dated photos of the daily opening state and the fault log over WhatsApp to the supervisor. A shared handset in the family is enough; nothing here needs a dedicated device.',
        },
        {
          text: '**Avoid sensor-based "smart toilets" with occupancy counters, IoT odour monitors and a dashboard.** They cost lakhs, the sensors fail in humidity within a year, the SaaS fee outlives the grant, and the dashboard tells you what a caretaker standing there already knows.',
        },
        {
          text: '**Avoid app-only or coin-operated turnstile access.** It excludes exactly the users with no smartphone and no change — labour, homeless residents, children — and turns a public facility into a filtered one. A person collecting ₹3 can waive it; a turnstile cannot.',
        },
        {
          text: '**Avoid any arrangement that puts a human being into a septic tank.** It is illegal under the Prohibition of Employment as Manual Scavengers Act 2013, it kills people every year, and a cheaper desludging quote is never a reason. Mechanised suction or nothing.',
        },
      ],
    },
  },

  'menstrual-health-program': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The biology is identical everywhere. Access to a shop, a working toilet latch and a disposal route is not — and those three, not awareness, are what decide whether a girl stays in class.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Pads are available and mostly affordable; the gap is the school toilet. No latch, no water, no bin, no place to change between periods — so girls hold it, or go home. Fix the four physical things first and run the sessions after, or you have taught a lesson the building contradicts.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Municipal schools serve migrant and construction-worker families where a girl may change schools mid-year. Keep the supply shelf tied to the school, not to a registered beneficiary list — a girl who joined in September needs a pad in September, not after verification.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Disposal is the unsolved end. Pads go into the drain and block it, or into the open bin and get sorted by hand by a sanitation worker. Agree the route with the ULB before the shelf opens: a covered bin, a marked yellow bag, and a scheduled pickup that someone is actually paid for.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'The shop is the barrier: a girl will not ask a male shopkeeper in her own lane for a packet. This is precisely where an SHG-run shelf and a woman teacher’s discreet ask-and-take routine change attendance, and where a boys’ session that ends the sniggering is doing real work.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Work through the ASHA and the ANM, who already carry the government scheme stock, and take it through the School Management Committee so it outlives the anchor teacher’s transfer. A programme resting on one motivated woman ends when she is posted elsewhere.',
        },
        {
          settlements: ['village'],
          text: 'Cloth is common and is not the enemy — badly dried cloth is. Cloth dried in the sun is safe; cloth hidden damp under a mattress because it cannot be hung in the open causes infection. Teach drying and give a private line, rather than telling families their cloth is shameful.',
        },
        {
          settlements: ['village'],
          text: 'Some households still practise seclusion during periods — separate sleeping, kitchen bans, temple bans. Do not open with a confrontation you will lose. Start with school attendance and a toilet that works; the norm shifts through mothers and grandmothers, and that takes terms, not a session.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'This is about staying in school and being comfortable, never about shame. Boys and men have a real rung here — ending the joke, stocking the shop, funding the bin — and a programme that leaves them out has left the problem in the room.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Class 5–7 girls get the session before menarche, not after — a first period that arrives unexplained at school is the one most likely to end in a girl staying home for a week. Age-appropriate, matter-of-fact, from a woman teacher or the ANM.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Class 5–7 boys get their own session in the same term. The single measurable output is that the laughing stops — a boy who does not react is why a girl walks to the toilet during break instead of waiting for the bell.',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Younger children can carry the practical part home: where the bin is, that a stained uniform is not a scandal, and that the shelf exists. Information moves between siblings faster than any assembly.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Older girls run the peer circle for the younger ones. A 16-year-old is believed on cramps, staining, and how to manage a school day in a way that no visiting facilitator is.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Keep the attendance count by week of month — the honest metric, and the only one that shows whether this worked. Pamphlets distributed is a number that flatters everybody and proves nothing.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Young men: stock the shelf, carry the SHG restock, and end the joke in the college canteen and the cricket ground. If a brother can be asked to buy a packet without a scene, an entire barrier disappears from that household.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'The anchor woman teacher runs the discreet ask-and-take shelf and holds the routine. Write the role into the SMC minutes with a named backup, so a transfer order does not end the programme.',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Mothers decide what a daughter is allowed to do during her period, so the mothers’ session is not an add-on — it is where seclusion practices actually get negotiated, by women, without an outsider lecturing.',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'Fathers and male shopkeepers: keep pads on the open shelf rather than under the counter wrapped in newspaper, and hand a packet over the way you would hand over soap. That one change in shop behaviour is worth a term of sessions.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Run the SHG production or bulk-supply line so the shelf restocks without a donor, train the facilitators, and hold the rule that no girl’s name is ever recorded against a pad she took.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Activate what already exists: the Menstrual Hygiene Scheme stock through the ASHA, RKSK peer educators, and the school composite grant for the toilet repairs. Most of this is funded already and simply not moving.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the disposal end — the covered bins, the collection tie-up, the incinerator if the ULB route genuinely does not exist. It is the least photogenic line in the budget and the one that decides whether the toilet stays usable.',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Grandmothers hold the seclusion rules in most households, and no session changes a practice they have not been part of. Invite them as participants with something to say, not as an obstacle to be worked around.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Retired women teachers and ANMs make the best facilitators available — they have the standing to say the words plainly in a room where a younger woman would be talked over.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Two rules. Never make a girl register her name to receive a pad, and never buy a machine whose consumable only one company sells.',
      rows: [
        {
          text: '**An SHG-run supply shelf** — locally stitched or bulk-bought pads at ₹2–₹5 a piece, in a cupboard the anchor teacher controls. No register of names, no beneficiary list, no photograph. The ask-and-take routine is the technology.',
        },
        {
          text: '**Clean cloth, dried in the sun** — works with no device, no cost and no supply chain, and is safe when it can be dried openly. The intervention is a private drying line and a shelf, not a lecture about cloth being backward.',
        },
        {
          text: '**A latch, a hook, a shelf and a covered bin per cubicle (₹800)** — the four physical items that decide whether a girl uses the school toilet at all. Cheaper than any session and more effective than most.',
        },
        {
          text: '**A menstrual cup (₹250–₹500, lasts 5–10 years)** — genuinely the cheapest option over time and generates no waste, but needs a private toilet with water and a real conversation. Offer it, never push it, and never as the default for someone who shares a toilet with twelve families.',
        },
        {
          text: '**A deep-burial pit or a scheduled yellow-bag pickup** — decided with the ULB before the shelf opens. Unglamorous, and the difference between a working toilet and a blocked drain that gets cleared by hand.',
        },
        {
          text: '**A paper attendance register, tallied by week of month** — the honest metric of whether this worked. A ₹6,000 Android and a free spreadsheet app is plenty if you want it typed; the register alone is enough.',
        },
        {
          text: '**Avoid small electric pad incinerators sold to schools.** They need a stable power supply, they are routinely operated below the temperature that avoids toxic emissions, they sit unused when the one trained teacher is absent, and the vendor is gone by year two. Deep burial or a ULB pickup beats a dead machine in a corner.',
        },
        {
          text: '**Avoid app-based or biometric "dispensing machines" that record who took a pad.** Registering a girl’s name against her period is the exact opposite of what this blueprint is for, the data sits on a vendor’s server, and the coin mechanism jams by the second term.',
        },
        {
          text: '**Avoid single-brand pad donation drives with no restocking plan.** Three months of free branded pads, then nothing, teaches girls to rely on a supply that leaves. An SHG line at ₹3 a pad that still exists in year three is worth more than a truckload.',
        },
      ],
    },
  },

  'plastic-free-market': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'Everywhere in India has a plastic ban on paper. What differs is whether an alternative is within arm’s reach at the counter — that, not the ban, is what decides the outcome.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Quick-commerce and delivery packaging now outweigh anything the wet market generates, and no bag library touches it. Be honest about scope: this blueprint fixes the market, and the market is worth fixing, but do not claim a ward-level plastic reduction you have not measured.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Organised vendors, high shopper turnover and a market association that can actually resolve things — so the deposit-and-return system works and a fee rebate for plastic-free stalls is a real lever. Two manned entrance points is enough for a 200-stall market.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Sabzi mandis and weekly bazaars where the vendor buys bags at about ₹80–₹120 a kilo out of his own margin. Lead with that: a vendor whose customers bring bags saves ₹300–₹600 a month, and that argument recruits faster than any environmental appeal.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Refill for staples — oil, rice, pulses, detergent — is still normal here and only needs restoring, not inventing. Anchor on the kirana shops that already sell loose and give them the counter signage; you are backing an existing practice, not importing a new one.',
        },
        {
          settlements: ['town', 'village'],
          text: 'The weekly haat is the whole market, so the rhythm is one day, not seven. A tailoring SHG stitching bags from upcycled cloth at ₹15–₹25 becomes a small livelihood line — the bag library is an income for someone, which is what keeps it stocked.',
        },
        {
          settlements: ['village'],
          text: 'Volumes are small but there is no waste collection at all, so what is not refused gets burnt behind the house or ends up in the field. Route it through the gram panchayat’s plastic waste management rules duty and the SHG federation; the panchayat can ban carry bags at the haat and mean it.',
        },
        {
          settlements: ['village'],
          text: 'Cloth, jute, steel dabbas and the leaf plate never fully left. The work here is refusing the substitution — stopping the ₹1 bag from replacing the thaila — which is easier than the reversal a city has to attempt.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'The bag library only works if somebody is standing at the entrance handing bags over. That is the job, and it suits people with an hour and no authority.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Own the household thaila. Carrying the cloth bag to the market and bringing it home is a whole job for an eight-year-old, and it is the habit the entire blueprint is trying to build.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Paint the entrance boards and the plastic-free stall signs, and hand out bags with a volunteer on market day. Lending, not lecturing — and never anywhere near the waste sorting, which is not children’s work.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the baseline survey week: which items drive bag use, which vendors already accept customer containers, and what deposit price shoppers accept. Without it the ₹10 deposit is a guess and the bags leave and never return.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Man the deposit-and-return counter on market day and track the return rate honestly. Under 60% returning means the deposit is too low or the counter is in the wrong place — say so at the monthly review rather than reporting bags distributed.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Recruit the 8–10 anchor vendors face to face, and lead with the ₹300–₹600 a month they stop spending on bags. Environmental framing is for the banner; margin is what gets a signature.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Negotiate with the market association: entrance space for the counters, the monthly plastic-free stall board, and a fee rebate if they will agree one. A bag library without the association’s consent gets moved to the back gate within a month.',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'As a vendor, keep a stack of paper bags and accept the customer’s own dabba for oil and curd without a comment. The vendor who makes it unremarkable does more than the campaign does.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Set up the tailoring SHG order properly — a costed rate per bag, a repeat order rather than a one-time donation, and payment on delivery. The bag library is a supply chain; treat it as one or it is a stock that depletes.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'ULB or panchayat: enforce the existing carry-bag rules at the market rather than announcing new ones, and give the plastic-free board a formal spot at the entrance. Recognition from the municipality costs nothing and is worth more than a rebate.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the first 2,000 bags and the refill dispensers, then step back. This should run on deposits and vendor savings by month four; a bag library that still needs a sponsor in year two has not worked.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Hold the bag counter on market day. Retired residents are the most reliable volunteers a weekly market has, and a familiar face at the gate gets bags returned in a way a stranger does not.',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Teach the jute thaila, the steel dabba and the newspaper wrap. This is living memory, not nostalgia — most people over 60 shopped for decades without a single carry bag and can show exactly how.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Talk to the sweepers each month and report what they find. Their bags are the honest measurement in this blueprint; everything else is self-reported.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Nothing here needs an app. The technology is a bag, a counter and a number chalked on a board — and the failure mode is buying a machine instead.',
      rows: [
        {
          text: '**A cloth bag from upcycled fabric, stitched by a tailoring SHG (₹15–₹25)** — the entire hardware of this blueprint. Local production means restocking is a phone call to someone in the same town, not a procurement cycle.',
        },
        {
          text: '**A ₹10–₹20 deposit-and-return counter** — a cash box, a tally register and a person. The deposit is the technology: a free bag is a gift that never comes back, a ₹20 deposit is a system.',
        },
        {
          text: '**Gravity refill dispensers for staples (₹1,500–₹4,000 a unit)** — oil, pulses, rice, detergent, with the vendor’s own weighing scale. No power, no calibration contract, no cartridge.',
        },
        {
          text: '**A chalkboard at the entrance** — bags out, bags back, plastic-free stall of the month. Works with no device at all, updates in ten seconds, and every shopper reads it. A dashboard nobody opens is not a substitute.',
        },
        {
          text: '**Paper bags and old newspaper** — for dry goods, at roughly ₹120–₹180 a kilo against ₹80–₹120 for plastic. The gap is small enough that a vendor whose customers bring their own bags still ends the month ahead.',
        },
        {
          text: '**A ₹6,000 Android and the camera** — photograph the stall board and the return-rate register each month into one WhatsApp group. That is the whole reporting stack this blueprint needs.',
        },
        {
          text: '**Avoid compostable and oxo-degradable bags as the answer.** Most so-called compostable bags need industrial composting your town does not have, oxo-degradable simply fragments into microplastic, and the label lets everyone feel finished. Reuse, not a different disposable.',
        },
        {
          text: '**Avoid reverse-vending machines and RFID-tracked bag systems.** Lakhs of capital, a service contract, and a machine that reads a chip in a cloth bag that will be washed. A person at a counter with a register has never needed a firmware update.',
        },
        {
          text: '**Avoid branded sponsor bags with a logo and no restocking plan.** Two thousand printed bags arrive, the photo is taken, and there is no order in year two. Insist any funder pays for a repeat SHG order rather than a one-off print run.',
        },
      ],
    },
  },

  'community-library': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The room is the constraint everywhere. What changes is who owns a spare one, and what the children are walking away from when they walk in.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'The competition is not other libraries, it is coaching classes and a phone. What a metro child does not have is quiet — a lit room where nobody is watching television and a homework question can be asked out loud. Sell the quiet, not the collection.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Space costs more than everything else combined, so do not rent. A society clubhouse in the afternoon, a church or temple hall between services, a garage, or a school classroom after hours — get the arrangement in writing however informal, or you will be moved out the week before exams.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Municipal and district libraries usually exist and are usually dying — three newspapers, a locked cupboard and a 4pm close. Reviving one beats founding one: the building, the shelves and often a librarian post already exist, and the ask is opening hours and a children’s corner.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'First-generation learners whose parents cannot help with homework, so the homework circle matters more than the shelf. Two college students on a weekday evening does more for a Class 8 maths result than five hundred donated books.',
        },
        {
          settlements: ['town', 'village'],
          text: 'The panchayat bhavan, the anganwadi in the afternoon, or a temple hall is your room. Get it into a gram sabha resolution with the hours named — a verbal arrangement ends the day the room is needed for a wedding.',
        },
        {
          settlements: ['village'],
          text: 'Books in the local language come first, English exam guides second, donated English novels last and probably not at all. A crate of discarded airport paperbacks is not a library; it is somebody else’s clearing-out that you now have to store.',
        },
        {
          settlements: ['village'],
          text: 'Power is the quiet constraint: without a fan and a working tube light the room is unusable from 6pm in summer, which is exactly when children are free. A ₹8,000 solar panel with two LED lights and a DC fan removes the dependency entirely and is the highest-value line in the budget.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'A library dies of an unreliable door, not of a thin collection. Nearly every role here exists to make sure the room opens when the board says it will.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Run the issue register during your own shift — name, book, date out, date back. Children keep this better than adults do, and a nine-year-old with the register is a member rather than a visitor.',
        },
        {
          ages: ['kids'],
          actor: 'individual',
          text: 'Shelve, dust and repair torn books with tape and brown paper. Half an hour a week, and it is why the collection still looks worth reading in year two.',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Bring a sibling. The single strongest predictor of a child turning up is another child from the same lane already going.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Take a homework-circle shift on weekday evenings. A college student who cleared Class 12 maths three years ago is the right teacher for Class 8 — recent enough to remember which step is confusing.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Own the roster and hold two names per shift. One volunteer per shift means the door is shut the day someone falls ill, and a library that was shut once is a library nobody trusts again.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the book drive against a written wishlist — local-language children’s books first, exam guides second — and refuse politely what does not fit. Learning to say no to a donation is a skill this blueprint needs.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Secure the room and get the arrangement in writing, however simple: which room, which hours, who holds the key, and what notice either side gives. This is the single point of failure in the whole blueprint.',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Come to the monthly parents’ evening. In first-generation-learner households the parents’ evening is doing as much work as the books — it is where a father learns his daughter is good at something.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Panchayat or ULB: pass the room and the hours in a resolution, fund the light, fan and solar panel from the untied grant, and connect to the district library’s book rotation if one runs.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the electrification, the shelving and a modest annual book budget — ₹10,000 a year for new local-language titles keeps regulars coming back. A one-time crate of English books is a donation to your own storeroom problem.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Train the volunteers in reading aloud and running a story hour. It looks like it needs no skill and it entirely does — the difference between forty children listening and eleven wandering out is technique.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Hold the afternoon shift. Retired residents can keep a fixed weekday slot that working adults and exam-season students cannot, and the reliable open door is the whole product.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Run the story hour for the under-eights. A retired teacher or a grandparent reading aloud twice a week builds the youngest regulars, and they are the ones still coming in five years.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Read the newspapers in the morning slot and stay. An adult present in the room is what makes parents comfortable sending a girl there after 5pm — presence is the safeguarding measure, and it is a real job.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'The temptation is a computer lab. Resist it until the door has opened reliably for a year — a tablet cart in a room that is locked half the week is the most common way this blueprint fails.',
      rows: [
        {
          text: '**A hardbound issue register (₹80)** — name, book, date out, date back. Works with no device at all, needs no charging, survives volunteer turnover, and a child can run it. Start here and do not upgrade until the shelf passes about a thousand books.',
        },
        {
          text: '**A tube light, a fan and a lockable door** — the three items that decide whether the room is usable at 6pm in May. Budget these before a single book. An unlit room with a fine collection sits empty.',
        },
        {
          text: '**A ₹8,000 solar panel with two LED lights and a DC fan** — removes the power-cut dependency completely and pays for itself against an unreliable connection within about three years.',
          settlements: ['town', 'village'],
        },
        {
          text: '**Mats and low open shelves over cupboards** — every book visible and reachable. A locked glass cupboard is how a collection stays pristine and unread; this is a design decision, not a budget one.',
        },
        {
          text: '**A printed hours board on the door, in the local language** — and then keep them. The board is the promise, and a library is judged on whether it opens when it said it would.',
        },
        {
          text: '**A ₹6,000 Android with a free offline cataloguing app, or a plain spreadsheet** — only once the collection passes a thousand books. Export the catalogue to a printed list every quarter; the phone will be lost or replaced and the list will not.',
        },
        {
          text: '**Avoid subscription e-library platforms and per-seat digital reading licences.** The content vanishes the month the grant ends, it needs a device per child that nobody has, and the vendor collects reading data on minors. A printed book you own does not expire.',
        },
        {
          text: '**Avoid donated tablet or computer labs before the door opens reliably.** The tablets need charging, security, a locked cupboard and a supervisor, and within eighteen months they are dead batteries in a cupboard being cited as proof the project happened.',
        },
        {
          text: '**Avoid accepting bulk donations of discarded English books.** Sorting, storing and eventually disposing of them costs volunteer hours you cannot spare, and shelves full of books nobody can read tell a child this room is not for them.',
        },
      ],
    },
  },
  // ---- batch 3 ----

  'school-kitchen-garden': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The crop calendar barely changes across India. What changes is whether you have land, whether water is reliable, and who is standing in the school compound during the summer holidays.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'No land — this is a grow-bag and terrace garden or it is nothing. Get the terrace load and waterproofing checked before 60 bags go up there. Watch the failure mode: a photogenic launch, a CSR banner, and 200 dead bags by October because nobody costed the watering.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Water is the binding constraint, not space. Plumb the handwash-station greywater and the RO reject line into the beds before you buy a single seed — a garden on municipal supply alone dies in the first April.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Private schools have space and PTA money but no PM POSHAN kitchen, so the harvest has nowhere to go. Fix the destination first — the school canteen, or a nearby anganwadi that will take the greens weekly.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'A PM POSHAN kitchen already exists and the available land is a boundary strip. The head cook picks the crop list; a vegetable she will not put in Tuesday’s sambar is a science project, not a kitchen garden.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Land is not the problem. Fencing and the summer holidays are — goats and 45 days of nobody watering kill more school gardens than any pest. Solve both on paper before sowing.',
        },
        {
          settlements: ['village'],
          text: 'The nearest Krishi Vigyan Kendra gives free soil testing and often free seed, and MGNREGA can fund the compost pit, the fence and a soak pit as a school works item. Route the plan through the School Management Committee so it survives a head-teacher transfer.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'A garden is one of the few projects where a nine-year-old and a retired farmer do work of comparable value. Give every band a named job, not a photo opportunity.',
      rows: [
        {
          ages: ['kids'],
          actor: 'individual',
          text: 'Water your class’s own bed on your named day and mark the growth chart. A child with a named bed turns up; a child told the school has a garden does not.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Run the harvest weighing — read the scale, call the number out, write it in the kitchen register. It is a real job with a real record and children do it well.',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Carry one cutting or a handful of saved seed home and plant it. The garden’s reach is measured in home pots, not school beds.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Classes 9–12 keep the crop calendar and the soil-moisture log, and hand it over intact to next year’s batch — the calendar is the thing that gets lost.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'NSS and NCC volunteers do the heavy weekend: bed raising, fence posts, the compost pit. This is the work that otherwise waits eighteen months for a budget line.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Own the summer-holiday watering roster — the single point of failure in every school garden in the country. Two names per week, written up before the term ends.',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Take two weeks of the holiday roster as a parent, and come to the harvest day. Parents who have watered the beds argue for the garden when the budget is questioned.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'The head cook decides the crop list and the harvest-day menu. She is the customer, and the garden is a supply chain to her stove.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Put the garden on the School Management Committee’s standing agenda and into the PM POSHAN records, so it is an obligation rather than one enthusiastic teacher’s hobby.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Arrange the free soil test and seasonal seed through the block agriculture officer or the KVK, and teach the compost method once properly rather than donating compost every term.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the fence, the water connection and the shade net. Do not fund the inauguration board — the fence is what is still standing in year three.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'A retired farmer or gardener holds one weekly hour. On a school day she is usually the only person on the ground who has actually grown food, and children can tell.',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Run the seed exchange and the tasting day — desi varieties from grandmothers’ kitchens, cooked the way children will actually eat greens.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Retired residents living near the school can water through Diwali and summer breaks when every family with children has travelled. Ask them in April, not in June.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'A kitchen garden needs almost no technology and is routinely sold a great deal of it. The test: does it still work in year three, after the donor, the teacher and the vendor have all moved on?',
      rows: [
        {
          text: '**A paper crop calendar and a wall growth chart** — free, needs no device, readable by a Class 3 child and by the cook. This is the entire information system.',
        },
        {
          text: '**A ₹300 kitchen weighing scale** — turns each harvest into a number that goes into the PM POSHAN register. Unweighed produce is invisible to every review that decides funding.',
        },
        {
          text: '**Gravity drip from a 200-litre drum (₹1,500–₹3,000)** — no pump, no power, no maintenance contract. Halves the water and survives the days nobody comes.',
        },
        {
          text: '**Mulch from the school’s own leaf litter and the kitchen’s vegetable waste** — free, and it does more for yield in a dry month than any input you could buy.',
        },
        {
          text: '**Free soil testing at the nearest KVK or a Soil Health Card** — tells you what the plot actually lacks, which is usually organic matter rather than the fertiliser a dealer will recommend.',
        },
        {
          text: '**Kisan Call Centre (1800-180-1551)** — free agronomy advice in your language, from any phone including a feature phone. No app, no data pack, no account.',
        },
        {
          text: '**Open-pollinated desi seed saved from last season** — free from year two onward, and the school keeps its own seed jar instead of a purchase order.',
        },
        {
          text: '**Avoid hybrid seed packets and any bundled input package tied to one dealer.** The seed will not breed true, so every year begins with a payment, and a garden that needs an annual purchase order is a garden that ends when the purchase order is questioned.',
        },
        {
          text: '**Avoid subscription hydroponics and vertical-farm kits (₹40,000 and up).** They stop the day the grant ends, cannot be repaired locally, and teach children a system they will never encounter again.',
        },
        {
          text: '**Avoid farm-management apps that want student names, photographs and attendance.** A garden log belongs on a wall chart. There is no reason a vendor should hold a database of which child watered which bed.',
        },
      ],
    },
  },

  'flood-early-warning': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The forty-five minutes you are trying to buy comes from a different place in every settlement — an upstream nallah, a district bulletin nobody relays, or an old man who remembers where the water reached in 2005.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'The flooding is drainage failure, not a river. Your gauge goes on the storm drain or the lake overflow, and the real fight is that the municipal control room already holds rainfall data it never pushes down to a lane. Ask to be added to the ward disaster cell’s own alert list.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'One ward contains high-rises and an informal settlement that flood on completely different clocks. Basements and ground-floor rooms are the risk in one; the whole home is the risk in the other. Building security guards are your first observers — brief them, they are already awake at 3am.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'What happens to you is decided upstream. Put observers at the upstream nallah or culvert, not in your own lane — a gauge in your street tells you the water has already arrived.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'IMD and Central Water Commission district bulletins exist and reach almost nobody. Most of the work here is relaying an official warning into lanes within ten minutes, not generating a new one.',
        },
        {
          settlements: ['town', 'village'],
          text: 'The official river gauge may be kilometres away and hours late. Pair formally with the upstream village so that their observer’s WATCH becomes your WARN — that handshake is the whole early-warning system.',
        },
        {
          settlements: ['village'],
          text: 'There is no ward officer. The gram panchayat’s disaster management committee owns this, the school or temple is the shelter, and livestock evacuation is a real step that plans routinely omit — then people refuse to move without their animals.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'One rule overrides everything below: no one under 18 goes near rising water, ever, for any reason. Children in this blueprint work indoors and before the season, and that work is not token.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Know your own household’s MOVE plan by heart — which door, which route, which building, who carries whom. A child who can recite it will get a distracted adult moving.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Draw and laminate the shelter route map for your lane and the household emergency card. Done in a school art period before the season, these are the things people grab at 2am.',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Pack the go-bag with a parent in May — documents in a plastic sleeve, medicines, torch, charger — and know exactly where it lives.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Take a gauge-observer shift only if you are 18 or over, always in pairs, always from dry ground, never wading. Under-18s in this band run the phone relay from home instead — that is the rule, not a suggestion.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Be one of the two named relayers for your lane’s alert group. Two names per lane, because one admin’s phone is a single point of failure at exactly the wrong hour.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Install Mausam and Damini and read the IMD nowcast at every shift handover, so the roster is reacting to rain upstream rather than to water at the gauge.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Keep the door-knock list for households with no smartphone, and knock at WARN — not at MOVE, when the lane is already unsafe to walk.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Own the escalation rule and the call to 112 and the district emergency operations centre. One named person, one alternate, both on the laminated card.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Hold the shelter keys — named holder, named alternate, both living within five minutes’ walk. A shelter nobody can unlock is not a shelter.',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Assign, by name and before the season, who moves the elderly, disabled or bedridden neighbour. Assigned during a flood, this never happens.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Get the ward drain map and the recorded flood marks from the ULB and calibrate the painted gauge against the last big flood, so WATCH, WARN and MOVE mean something measured.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the pre-monsoon drill, the raincoats, the torches and the shelter signage. Do not fund a sensor — the roster is the asset, and it costs almost nothing.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Set the danger marks. The oldest residents remember where the water reached in which year, and no instrument in the budget can reconstruct that. This is the highest-value hour anyone gives to this blueprint.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Put yourself on the assisted-evacuation list if you cannot move quickly. Saying so in April is the entire point; saying so at MOVE is too late.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Every rupee spent on sensors here is a rupee not spent on the roster, and the roster is what actually saves people. The test: does it work when the power is out, the network is congested and it is raining hard?',
      rows: [
        {
          text: '**A painted gauge on a wall or pillar (₹500 of enamel and a stencil)** — no device at all, readable by anyone from a distance, never out of battery, and it survives being submerged.',
        },
        {
          text: '**Whistles and a hand siren (₹100–₹1,500)** — the MOVE signal for households with no phone, and the one that still works when the network drops. It always drops.',
        },
        {
          text: '**Mausam and Damini (IMD, free)** — official rainfall nowcast and lightning alerts, on a ₹6,000 Android, with no subscription and no vendor between you and the data.',
        },
        {
          text: '**WhatsApp with two named relayers per lane** — free and already on every phone. The reliability comes from the two names, not from the app; write them on the laminated card.',
        },
        {
          text: '**112 and the district EOC number, printed on every observer card** — free from any phone including a feature phone, and it works when your group admin is asleep.',
        },
        {
          text: '**A ₹250 rain gauge, or a marked plastic bottle** — local rainfall in millimetres. Two seasons of readings against the gauge tells you your own ward’s trigger threshold.',
        },
        {
          text: '**A ₹600 head torch and a ₹800 power bank per observer** — floods arrive at night and the supply is the first thing to go.',
        },
        {
          text: '**Avoid CSR-donated IoT water sensors on a vendor SaaS dashboard.** The licence typically lapses about two years after the grant, the readings live on someone else’s server, and the money bought the one thing that does not save anyone.',
        },
        {
          text: '**Avoid any alert design that depends on one admin, one phone or one SIM.** Congestion, a dead battery or one person at a wedding is all it takes, and that is precisely when you need it.',
        },
        {
          text: '**Avoid paid mass-SMS and siren platforms billed per message.** SMS is deprioritised in exactly the congestion a flood creates. A knock on a door is not.',
        },
      ],
    },
  },

  'air-quality-watch': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The monitor is the same everywhere. What differs is who is burning what, and whether the ULB already has a clean-air budget you can point your monthly action at.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'CPCB reference stations already exist here, so anchor to the nearest one instead of claiming your low-cost readings are absolute. The dominant sources are traffic and construction, which means the argument is with a builder and a traffic plan, not with a farmer.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'If your city is one of the NCAP non-attainment cities it already has an approved clean-air action plan and money attached. Get the plan, pick your monthly mitigation from inside it, and the funding argument is half won before you start.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Brick kilns, small industrial units and unpaved roads dominate. The mitigation that actually moves the curve is paving or watering one stretch and fixing one kiln’s hours — not a poster campaign.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'The municipality’s own waste burning at the dump is frequently the single largest local source. Say this plainly when the data shows it — the uncomfortable finding is also the cheapest fix in the blueprint.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Household biomass cooking and crop residue dominate, and indoor air is far worse than outdoor. The real mitigation is LPG refill affordability under PMUY and a working chimney, not an outdoor monitor.',
        },
        {
          settlements: ['village'],
          text: 'Run two monitors: one at the school, one inside a kitchen at cooking time. The gap between those two numbers is the entire argument, and it is usually shocking enough to change behaviour without any meeting.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Measurement is only half of this. Naming the source and holding the monthly meeting is the other half, and different ages are good at different halves.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Run the visibility check — same landmark, same time each morning, one tick in a register. A month of that is a genuine dataset and it costs nothing.',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Report smoke to an adult — where, and at what time. Children see the back lanes adults drive past. Never approach a burning pile.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Draw the monthly numbers as a poster for the school gate. Three readings on a wall reach more parents than any dashboard link.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Mount and maintain the monitors: Wi-Fi setup, monthly cleaning of the inlet, checking the SD card. Neglected sensors drift and then get used to argue against you.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Walk the source survey with the first month’s data — photograph and geotag every burning spot, dust stretch, idling zone and unscreened construction site.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'File complaints on the CPCB SAMEER app with the log attached and chase each ticket number to closure. An unclosed ticket is data too.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Write and send the daily three-number morning post. It takes four minutes and it is the reason anyone comes to the monthly meeting.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Chair the monthly half-hour, pick exactly one mitigation, name one owner. A meeting that picks three actions delivers none.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Stop the municipality’s own waste burning first, then the private ones. Enforcing against residents while your staff light the dump ends the whole effort.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund monitors, the calibration fortnight and the paving of one dust stretch. Refuse to fund classroom air purifiers — they treat one room, ignore the source, and need ₹3,000 a year of filters nobody buys in year two.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the raw data archive and the relationship with the reference station. When a builder disputes a number, the two-week co-location record is the whole reply.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Keep the symptom diary. Elderly and asthmatic residents feel the curve before it is published, and a dated record of inhaler use is what makes a number matter to a ward officer.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Have the conversation with whoever is burning — usually a neighbour, a watchman or a sweeper doing what he was told. An elder can raise it without it turning into a fight.',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Move the daily walk out of the 6–9am peak on high days and keep windows shut till mid-morning. Small, unglamorous, and the largest single reduction in personal exposure available.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'This is the blueprint most likely to be sold expensive hardware. The tests: can you export your own raw data, can it be repaired in your district, and does it still read when the subscription lapses?',
      rows: [
        {
          text: '**An open-hardware PM2.5 monitor such as AirGradient (₹6,000–₹12,000)** — open firmware, raw CSV that stays with you, and a board a local electronics shop can actually fix.',
        },
        {
          text: '**Two weeks of co-location beside the nearest CPCB reference station** — free, and it converts your readings from an opinion into a defensible correction factor.',
        },
        {
          text: '**SAMEER (CPCB, free)** — official AQI plus a complaint channel that issues a ticket number. A WhatsApp forward to an officer generates nothing you can follow up.',
        },
        {
          text: '**A daily WhatsApp post with three numbers** — ₹0, ninety seconds, and read by more people than any dashboard you could build.',
        },
        {
          text: '**A paper burning-spot logbook with date, time and location** — works with no device at all, and a dated handwritten log is what a pollution board acts on.',
        },
        {
          text: '**Your own eyes at a fixed landmark** — pick a building roughly a kilometre away and record daily whether it is visible. No device, no cost, and it correlates well enough to argue with.',
        },
        {
          text: '**Any smartphone camera with timestamp and location switched on** — a photograph of an unscreened site at a known hour is evidence in a way a reading alone is not.',
        },
        {
          text: '**Avoid monitors whose data only appears inside the vendor’s cloud app.** When the subscription lapses, two years of your locality’s history goes with it. Ask for raw CSV export in writing before you buy.',
        },
        {
          text: '**Avoid presenting a low-cost sensor reading as a regulatory number.** An uncalibrated figure gets your complaint dismissed outright. Say indicative trend, cite CPCB for the legal value, and you keep your credibility.',
        },
        {
          text: '**Avoid accepting classroom air purifiers as the CSR outcome.** They make one room briefly better, leave the source untouched, and let everyone declare the problem addressed.',
        },
      ],
    },
  },

  'accessible-ramp-audit': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The RPwD Act applies everywhere. What changes is which four buildings actually matter to a disabled resident’s week, and which budget line is already sitting unspent.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Audit the interchange, not the stretch — a metro station, a skywalk and a foot overbridge with a lift that has been out for eight months. One broken lift ends an entire journey, so a working-lift log is worth more than three new ramps.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'The real barrier is parked vehicles and encroachment on footpaths that already exist, not missing ramps. That fix is enforcement and vendor-zone marking, which is political rather than technical — plan for that fight.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'The ULB usually has an unspent accessibility budget and unmet RPwD obligations on its own buildings. An RTI asking what was allotted and what was spent moves things faster than a request letter.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'There is often no footpath at all. The ask is a level, obstacle-free edge and a usable ramp at the PHC, the school, the bank and the ration shop — tactile tiles are a later conversation.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Four buildings decide everything: panchayat office, anganwadi, PHC and ration shop. MGNREGA and the 15th Finance Commission tied grant can both fund ramps at these — ask the secretary which is easier this quarter.',
        },
        {
          settlements: ['village'],
          text: 'The barrier is distance and mud, not kerbs. Audit the route to the bus stop and whether it survives a monsoon, and run a UDID enrolment camp alongside — the card unlocks pension and travel concessions that no ramp can.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Disabled residents run this audit; they are not its subject matter. Anyone doing the scoring walk on their behalf has already got the design wrong.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'A disabled child names the places she cannot enter — the school toilet, the upstairs classroom, the shop with a step. That list is primary data, and it is usually the first time anyone has written it down.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Paint the ramp edges and hazard markings on the volunteer weekend. High-contrast edge paint is a genuine safety fix, not busywork.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Wheelchair and cane users aged 13–25 lead the scoring walk on their own route to school or college. They know every bad kerb on it already; the audit just records what they have been navigating for years.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Measure and photograph — gradient against the 1:12 standard, clear width, kerb height, obstacle position. A measured ask gets an engineered reply; a complaint gets a file note.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'NSS volunteers build the volunteer-list ramps and clear the encroachment in one weekend sprint, so the audit produces something visible before the ULB has replied to anything.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'File the RTI on the accessibility budget and track the reply. Ten rupees and thirty days, and it changes the tone of every subsequent meeting.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Brief shopkeepers one at a time and run the recognition sticker round. Three visible stickers on a street does more to the holdouts than any notice.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Get the ward engineer to walk the stretch with the audit team. A joint walk turns a report into a work order; a report posted to the office turns into a report in an office.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'A disabled persons’ organisation holds the method and the 90-day re-audit discipline. If there is no DPO locally, forming one is the more valuable outcome of this project than the ramps.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund precast ramps, kerb cuts and tactile tiles at the four buildings that matter. A sensitisation workshop instead of a ramp is a way of spending money without changing anything.',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Notice that escorting is not access. If your relative can only leave the house when you are free, the audit has found a barrier — record it as one rather than absorbing it.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Elderly residents with walkers and sticks score the same stretch separately. Where their findings overlap with the wheelchair findings, the ask stops being negotiable.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Hold the 90-day re-audit date. Volunteers reliably drop the follow-up; retired residents reliably keep a calendar, and the before/after pair is the only proof this works.',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Name what you have stopped doing — the temple you no longer visit, the bank branch you gave up entering. A list of abandoned destinations is the sharpest evidence in this whole audit.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'This audit runs on a tape measure and a printed sheet. Everything sold above that price point is usually selling a report, and reports are exactly what this blueprint is trying to stop producing.',
      rows: [
        {
          text: '**A ₹150 measuring tape and a printed score sheet** — the entire audit works with no device. A taped gradient is evidence where an opinion is not.',
        },
        {
          text: '**A ₹50 spirit level, or the free bubble level built into any smartphone** — checks a ramp against the 1:12 standard in ten seconds, which is how you discover most existing ramps fail it.',
        },
        {
          text: '**Any smartphone camera with location and timestamp on** — photo plus measurement plus location is functionally a draft work order.',
        },
        {
          text: '**The Sugamya Bharat Abhiyan app (free)** — official complaint channel that issues a ticket number, which a verbal request to the ward office never does.',
        },
        {
          text: '**A precast concrete ramp, or a portable aluminium ramp at ₹4,000–₹9,000** — solves a single shop entrance in a day. Portable ones also travel to the next street.',
        },
        {
          text: '**UDID enrolment (swavlambancard.gov.in) run alongside the audit** — free, and the card unlocks pension, rail concession and reservations that a kerb cut cannot.',
        },
        {
          text: '**An RTI at ₹10** — the cheapest instrument here. Ask what the ULB budgeted for accessibility and what it spent; the gap is your agenda for the year.',
        },
        {
          text: '**Avoid paid accessibility certification and audit-software licences.** Fifty thousand rupees for a PDF. The RPwD harmonised guidelines are free to download, and a disabled resident with a tape measure is the better instrument.',
        },
        {
          text: '**Avoid apps that crowdsource accessibility ratings into a private database.** Your locality does the survey work, a company owns the dataset, and not one ramp gets built out of it.',
        },
        {
          text: '**Avoid accepting a ramp steeper than 1:12 because the budget had to be spent.** An unusable ramp closes the case in the file while changing nothing on the ground, and it is then very hard to reopen.',
        },
      ],
    },
  },

  'shg-livelihood-incubator': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The bootcamp content barely changes. The buyer does — and the buyer is what determines whether a group is still trading at day 180.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Urban SHGs sit under DAY-NULM, and the opportunity is institutional: housekeeping, tiffin, canteen and society contracts. One apartment complex on a monthly contract is worth more than a year of mela stalls.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Rent and raw-material cost eat the margin here. Put real rent into the unit costing or the plan is fiction. Access to a shared kitchen or cold storage matters more to these groups than another training day.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Institutional buyers are within reach — hostels, hospitals, mid-day meal kitchens, small hotels. One supply contract with a payment cycle beats fifty retail customers, provided the group can survive 45-day payment terms.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'The weekly haat is still the market. The wins are unglamorous: standardised weight, a sealed pack, a printed label with a phone number. That alone moves the price a group can ask.',
        },
        {
          settlements: ['town', 'village'],
          text: 'DAY-NRLM cluster-level federations already exist and have money and staff. Work through them. A parallel structure competes with the one the government is funding and loses.',
        },
        {
          settlements: ['village'],
          text: 'Raw material is local — produce, dairy, forest, weaving — and the bottleneck is aggregation and transport, not skill. Solve the twice-weekly pickup before you teach anybody pricing.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'The women in the group run the enterprise and hold the money. Everyone else here is support staff, including the incubator. And no child works in production — that line is not negotiable.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'No child does production work in this blueprint, paid or unpaid, at any stage. If the unit economics only close with a child’s labour in them, the unit economics do not close.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Design the label and the logo in a school art period. A child-drawn label reliably beats a downloaded template and costs nothing to print.',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Be the honest taste panel. Children of members will say a pickle is too salty when adults in the room will not.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Run the WhatsApp Business catalogue — photograph the product in daylight against a plain cloth, answer enquiries the same day. The group’s sons and daughters are the digital team it cannot afford to hire.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Do the paperwork afternoon: Udyam registration, FSSAI basic registration at ₹100 a year, and a GST threshold check. Two hours of forms that open the institutional buyers.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Keep the books weekly in a ₹40 register and reconcile against cash in hand. More groups collapse from untracked money than from a bad market.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Teach UPI and QR to the members who do not use it — twenty minutes each, sitting beside them, not a class. Then leave the printed QR with the group, not on your phone.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'SHG members set the price, hold the money and sign every document. The incubator advises and never signs — the moment it does, the enterprise is the incubator’s.',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'An experienced local entrepreneur mentors two or three groups fortnightly, on whatever the market said that fortnight. Not a syllabus — a response.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Block NRLM or NULM staff do the bank linkage and the community investment fund. Ask what public money is available before raising any private money at all.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the seed pool and equipment with no equity, no brand credit on the packaging and no exclusive supply clause. Any of those three turns a livelihood into a supply arrangement.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the curriculum and the day-90 review, including the hard part — telling a group its plan does not work while the seed grant is still small enough to survive.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'A retired bank branch manager or accountant is the single most useful volunteer available to this blueprint. She reads a sanction letter for what it actually says about interest and recovery.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Senior artisans teach the craft skill — and are paid for teaching it. Calling a master weaver’s time volunteering is how the skill stops being passed on.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'A group that cannot keep a paper cash book will not keep an app. Everything here is either free, under ₹2,000, or already in someone’s pocket.',
      rows: [
        {
          text: '**WhatsApp Business (free)** — catalogue, broadcast list and order thread in an app every member already has. No listing fee, no commission, no marketplace between the group and its customer.',
        },
        {
          text: '**A ₹40 cash book and a ₹20 ledger** — works with no device at all, survives a lost phone, and is what a bank officer actually wants to see when assessing a loan.',
        },
        {
          text: '**UPI on a shared ₹6,000 Android, plus a printed QR standee** — the QR costs nothing and keeps taking payments even when the handset is with another member.',
        },
        {
          text: '**A ₹1,500 digital weighing scale and a ₹2,000 hand sealer** — standard weight in a sealed pack is most of the price gap between a haat rate and a shop rate.',
        },
        {
          text: '**Udyam registration (free) and FSSAI basic registration (₹100 a year)** — the two papers every institutional buyer asks for before the first order.',
        },
        {
          text: '**ONDC or GeM seller registration (free)** — worth doing only once packaging and fulfilment are steady. A listing you cannot supply is a bad-review factory.',
        },
        {
          text: '**A ₹300 sticker print run — name, net weight, date, phone number** — the cheapest trust-building available, and the thing that lets a customer reorder.',
        },
        {
          text: '**Avoid app-based instant loans and daily-collection lenders.** The effective rate runs 30–60% a year, and groups repay them ahead of the bank loan — destroying the credit history that took five years of discipline to build.',
        },
        {
          text: '**Avoid marketing partners who ask for exclusive selling rights.** The group loses the customer relationship and with it the ability to set its own price, which was the entire point of the bootcamp.',
        },
        {
          text: '**Avoid buying inventory software or a website before ₹1 lakh of cumulative sales.** The constraint at that stage is finding the buyer, and no software has ever found one.',
        },
      ],
    },
  },

  'tele-health-kiosk': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'A kiosk is only worth building where the doctor is genuinely out of reach at the hour people are free. In some settlements that is distance; in others it is opening times.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'This is not a village kiosk — it is a shift-hours clinic at a construction labour camp or a slum pocket where the dispensary is two kilometres away and open exactly when people are working. Evening hours are the whole design.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Doctors are physically present, so duplicating a first consult is waste. The gap here is queue and timing: use the kiosk for chronic follow-up on BP and diabetes, and for reading lab reports to people who were handed them without explanation.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'The value is triage — preventing an avoidable trip to a district hospital OPD that costs a day’s wage plus fare. Measure success in trips not made, not in consults done.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Pair with the PHC rather than setting up beside it. A kiosk the PHC sees as competition loses the referral link, and without the referral link the kiosk is unsafe by design.',
        },
        {
          settlements: ['town', 'village'],
          text: 'eSanjeevani already provides free doctor consults through Health and Wellness Centres. What is missing is the trained operator, the diagnostics kit and a private room — so fund those and stop trying to procure doctors.',
        },
        {
          settlements: ['village'],
          text: 'Network is the binding constraint. Test every carrier at noon and at 7pm before choosing the room. Where 4G genuinely fails, run scheduled audio-only consults and one visiting-doctor day rather than pretending a video system works.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'The kiosk’s quiet, highest-value work is chronic care for people over 60. Everything else it does should be arranged so that work still happens on a busy day.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Children attend with a parent, never alone. The kiosk’s real paediatric job is growth monitoring and flagging immunisations due, done alongside the anganwadi rather than in competition with it.',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'A school health screening day at the kiosk — vision, hearing, dental, haemoglobin. A vision problem found in Class 3 rather than Class 9 changes what a child can become.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Train and work as the kiosk operator. A GNM or paramedical graduate from the village, employed and paid a real salary — this is a job, and calling it volunteering is why kiosks close in month four.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the appointment register and the referral follow-up calls. Checking whether a referral actually happened is the single practice that separates a kiosk from a photo booth.',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Help elders create an ABHA and read discharge summaries aloud to them. Low literacy, not distance, is the second barrier here and nobody funds it.',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Hold a fixed adolescent hour with a woman operator on duty. Menstrual health, anaemia and mental health do not get asked about in a mixed queue, at any age.',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Decide the ₹20–50 booking fee and the free list at the panchayat, publicly and once. Who never pays should be a written rule, not an operator’s judgement at the desk.',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'The PHC medical officer names herself the referral contact and signs off the referral slip format. Without that signature the kiosk is a shop selling consultations.',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Bring the household’s BP and sugar readings on one card. Chronic care runs on a family calendar; treated as individual events, the follow-ups get missed.',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the room, the diagnostics kit and two full years of the operator’s salary. A kiosk funded for equipment but not staff is a well-photographed cupboard by month four.',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the records discipline and the privacy rule: consult records do not leave the room and are not discussed outside it. Say this aloud at the opening, and mean it.',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Monthly BP and sugar checks are the kiosk’s highest-value work. Seniors are the main users, so schedule them first in the day rather than last, when the operator is tired and the queue is long.',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'A locally respected elder sits with the queue on consult days. As often as distance, the reason people do not come is embarrassment, and that is a person-shaped problem.',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Carry your actual medicine strips to every consult. A photograph of the strip beats a remembered name, and half of chronic-care errors start with a wrong recollection.',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Everything here must keep working through a power cut, a dead SIM and the end of the grant. If a component stops when the subscription lapses, it is not part of a health system.',
      rows: [
        {
          text: '**eSanjeevani (free, Government of India)** — the doctor supply itself. Runs on a ₹6,000 Android over ordinary 4G, costs nothing per consult, and does not end with a funding cycle.',
        },
        {
          text: '**A refurbished tablet or laptop (₹8,000–₹15,000) with a ₹700 clip-on lens** — good enough for a video consult, and replaceable locally when it is dropped, which it will be.',
        },
        {
          text: '**A cloud-free diagnostics kit: BP monitor ₹1,800, glucometer ₹1,200 plus ₹8 a strip, pulse oximeter ₹800, thermometer, adult scale** — every reading visible on the device and written on paper.',
        },
        {
          text: '**A paper consult register and a household health card** — works with no device at all, survives a dead battery, and is the record the family actually keeps and brings back.',
        },
        {
          text: '**104 health helpline and 108 ambulance** — free from any phone including a feature phone. The escalation route, and the one thing the operator must never improvise.',
        },
        {
          text: '**A scheduled audio-only consult over a plain phone call** — where 4G is unreliable, a doctor call at a fixed hour every week is worth far more than a video setup that works one day in three.',
        },
        {
          text: '**A ₹4,000 solar panel and battery for the consult room** — a consult day cancelled by a power cut costs more trust than the panel costs money.',
        },
        {
          text: '**Avoid private telemedicine apps that monetise prescriptions or route to a tied pharmacy.** The consult is free because the medicine sale is not, and the patient has no way of knowing that.',
        },
        {
          text: '**Avoid AI symptom-checkers used in place of the doctor slot.** They shift clinical liability onto an unlicensed operator, and they fail on precisely the red flags this design exists to catch early.',
        },
        {
          text: '**Avoid records systems that upload patient data to a vendor cloud without ABDM compliance and written consent.** The village will find out. When trust in the room’s privacy goes, the adolescent and mental-health consults stop first.',
        },
      ],
    },
  },
  // ---- batch 4 ----

  'ward-tree-census-greening': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'A tree census is the same walk everywhere. What changes is who owns the pit you want to plant in, what kills the sapling in year one, and which nursery actually stocks natives.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Every street tree sits under a Tree Authority constituted by the state Tree Act, and cutting, pruning or even pit-digging needs its permission. Hand the census to the ward office in a form it accepts — a CSV of species, girth and location is a document a municipal tree officer can act on, while a WhatsApp album is not.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Overhead wires, ducts and a two-metre footpath decide species more than aesthetics — plant a tall native under an 11kV line and you have funded next year’s hacking. RWAs can adopt street stretches; get that in writing before planting.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'NSS and NCC units make excellent census crews and cost nothing but a briefing. Commercial nurseries stock what sells — gulmohar, ashoka, rain tree — so pre-book natives from the forest department nursery by February or you will plant exotics by default.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Canopy loss here is recent enough that empty pits are plentiful and people remember the trees that stood in them. The municipal nursery usually gives saplings free under state greening schemes — the real cost is guards and watering, not stock.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Cattle and goats kill more saplings than drought ever does. The tree guard is the budget line, not the sapling — ₹400–₹900 of guard protecting a free plant. Take the planting through the gram sabha so the site is allotted rather than tolerated.',
        },
        {
          settlements: ['village'],
          text: 'Count on common land, temple groves, school compounds, canal and field bunds, not just roadsides. MGNREGS pays for pit digging and for plantation-and-maintenance works, and a JFMC or van panchayat may already hold the mandate — join it rather than starting parallel.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'A census is measuring, recording and walking; greening is digging, watering and remembering. Between those there is real work for every age — and the watering rota is where most projects quietly fail.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Hold the tape at chest height and call out the girth while an adult writes — a nine-year-old does this accurately and it is the measurement the whole census turns on',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Adopt the sapling outside the house: 10 litres on alternate days through the first two dry seasons. A named child with a watering can beats an unnamed committee every time',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Census the school compound first as an eco-club project — smaller, safer and it teaches the protocol before anyone steps onto a street',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Take one street per NSS or NCC crew: species, girth, health flag, geotagged photo. Two weekends of college volunteers maps a whole ward',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Build the ward’s species list against a local ID chart and flag what is missing — a street of only exotics is a finding, not a failure of the survey',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the 3-month and 6-month survival audit against the census map. This is the step everybody skips, which is exactly why nobody knows what their plantation drives achieved',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Deal with the ward office and the tree officer — permissions for pits, reporting dead and hollow trees, and getting the census formally received rather than merely emailed',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'Pre-book saplings from the forest department or a native nursery by February; good natives are gone before the first rain',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Sign up as the named caretaker for the sapling nearest your house or shop — presence, not expertise, is the qualification',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund guards, compost and two years of watering rather than sapling counts. Saplings are often free; survival is what costs money and nobody sponsors it',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Say which species stood on this street thirty years ago and which ones survived the road widening. That memory is siting data no nursery catalogue holds',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Water in the early morning and late evening, when the water actually stays. Someone at home through the day is the only person who can hold that hour',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Shopkeepers and elders on the street make the best caretakers because they are present all day and notice a guard gone missing the same afternoon',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'A census is a measuring tape, a chart and a walk. Every tool below is free or under ₹2,000, keeps the ward’s data in the ward’s hands, and still works the year the funding stops.',
      rows: [
        {
          text: '**A ₹150 measuring tape and a printed paper form** — species, girth at chest height, health flag, street and nearest house number. This is the no-device option and it produces a census a municipal office will accept',
        },
        {
          text: '**Any ₹6,000 Android camera** — a photo with location on carries GPS coordinates in its own EXIF data. No app, no account, no upload required to geotag a tree',
        },
        {
          text: '**OpenStreetMap with StreetComplete or Every Door** — free Android apps that work fully offline and sync when signal returns. The trees land in a public commons nobody can take away or charge you for later',
        },
        {
          text: '**KoboToolbox or ODK Collect** — free offline survey forms, CSV export, self-hostable. Built for field data collection where the network is not, and the data file is yours',
        },
        {
          text: '**The state forest department’s native species list and the India Biodiversity Portal** — free identification references that will tell you what belongs on this soil rather than what a nursery has surplus of',
        },
        {
          text: '**Numbered aluminium tags on a loose wire collar (about ₹8 each)** — never nailed into the trunk. Loose enough to allow girth growth, checked at the survival audit',
        },
        {
          text: '**Avoid proprietary "smart city tree management" platforms.** They charge a per-tree annual licence, hold your census in a vendor cloud, and the ward usually cannot export its own data when the contract lapses — which it will',
        },
        {
          text: '**Avoid QR-code tree tags tied to one startup’s app.** The code is dead the day the company pivots, and it takes the tree’s record with it. Paint or stamp the census number and keep the paper register',
        },
        {
          text: '**Avoid drone canopy surveys sold as a substitute for the walk.** They cost more, need DGCA clearance, and cannot tell you a tree is hollow at the base or that its guard was stolen last week',
        },
      ],
    },
  },

  'e-waste-collection-drive': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The drive day is identical everywhere. What changes is whether an authorised recycler will send a truck for your tonnage — and below a certain volume, nobody will.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Several authorised recyclers compete here, so take three quotes and check every one against the state pollution board’s list. Many corporations already run e-waste collection centres — find that before you pay anyone for a service the city provides free.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Apartment clusters give you scale: one society drive can produce 300–500 kg, which is truck-worthy on its own. An employer joining as a bulk consumer under the E-Waste Rules brings both volume and a legal obligation that pays the transport.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'One authorised recycler often covers the whole district and wants a 200–500 kg minimum before dispatching a vehicle. Club three or four localities onto the same date — a single ward rarely clears the bar alone.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'No recycler within reach, so the drive becomes collect-and-store with a quarterly pickup. That needs a dry lockable room and a hard rule that the store is emptied on schedule — an e-waste room that is never cleared is just a dump with a padlock.',
        },
        {
          settlements: ['town', 'village'],
          text: 'The kabadi network is the only existing route and fighting it fails. Offer the kabadiwala a better price for boards, batteries and CFLs routed to the authorised recycler, record the weights, and you have converted a competitor into the collection system.',
        },
        {
          settlements: ['village'],
          text: 'The waste stream is mostly dry-cell and lead-acid batteries, CFLs, tube lights, dead feature phones and solar lantern packs. A school storeroom plus the panchayat vehicle to the block town on a fixed date is the entire logistics chain.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Children are the best publicists this drive has and must never be its sorters. Boards, batteries, CFLs and tube lights carry lead, mercury and cadmium — a cracked tube light in a child’s hands is a real exposure, not a theoretical one.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Do the loft survey with a parent — point at what is dead, an adult carries it down. Children do not lift, open or sort e-waste at any point in this drive, and that rule is not negotiable on the day',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Run the eco-club publicity: the yes/no list poster, the announcement at assembly, and the "bring one dead gadget" homework that reliably out-collects every adult campaign',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Keep the tally at the registration desk — names, households, running kilo total. A real job, at a table, well away from the sorting tarp',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Sort and weigh by category wearing nitrile gloves. Nothing is ever dismantled, opened or stripped — no battery pack, no CRT, no board. Categories in, lid on, truck out',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Carry the publicity: market posters, the RWA groups, and a reminder the evening before. Attendance on drive day is decided the week before it',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Photograph the recycler’s receipt and the loaded truck, and publish the tally the same evening. The receipt is what separates this from a drive that quietly fed the same informal burners',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Do the tie-up before anything else: verify the recycler against the CPCB or state board authorised list, get the authorisation number in writing, and agree data-destruction certificates for storage devices',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'Wipe your own drives and phones before handing them over. A factory reset on an old Android is not erasure — remove the storage or accept the recycler’s certificate, not a verbal assurance',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Route office IT scrap through the same drive as a bulk consumer and pay the transport. Your obsolete laptops make the tonnage that makes the truck come for everyone else’s toasters',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'The ULB provides the drop point, the vehicle and the storage room. Sanitation staff must never be asked to sort e-waste bare-handed — supply gloves or do not ask',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Elders hold the loft’s institutional memory — what is stored where, and what has been waiting since 2009. They are usually the reason things finally leave the house',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Sit at the drop point through the working day and take receipt. The 10am–4pm shift is exactly what employed volunteers cannot cover and retired people can',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Bring the lead-acid inverter battery in rather than selling it at the gate — that battery is the single highest-value and highest-toxicity item most households own',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'The whole drive runs on a scale, a register and a gloved pair of hands. Everything sold as a "traceability solution" here is a subscription wrapped around a receipt book.',
      rows: [
        {
          text: '**The CPCB and state pollution board authorised recycler lists** — free, public, and the only verification that matters. Print the page, carry it, and match the authorisation number on the receipt against it',
        },
        {
          text: '**A ₹1,500 platform weighing scale (100 kg)** — public weighing in front of the person handing over is what makes the tally credible. One scale serves a ward for years',
        },
        {
          text: '**A carbon-copy receipt book (about ₹120) and a hardbound register** — the no-device option and the audit trail. One copy to the household, one stays with the ward register',
        },
        {
          text: '**Nitrile gloves (about ₹8 a pair) and a rigid HDPE drum with a lid for batteries and CFLs** — the separate drum is what stops a broken tube light from putting mercury through the whole sorting pile',
        },
        {
          text: '**Any ₹6,000 Android camera** — photograph the recycler’s receipt, the authorisation number and the loaded truck. Three photos are the entire chain-of-custody record and they cost nothing',
        },
        {
          text: '**A free Google Sheet or a KoboToolbox form** — quarter, category, kilos, recycler. Exportable, shareable, and readable by whoever runs the drive after you',
        },
        {
          text: '**Avoid e-waste pickup apps that pay per kilo but will not name their downstream recycler.** Several aggregate and resell straight back into informal dismantling. Ask for the authorisation number; if it does not come, walk away',
        },
        {
          text: '**Avoid RFID or QR "traceability platforms" bundled with the tie-up.** An annual licence locks your tally in a dashboard you lose when the contract lapses. A register plus photographed receipts is audit-proof and free',
        },
        {
          text: '**Avoid burning or acid-stripping anything locally, including "just the wires".** It is the precise harm this drive exists to stop, it poisons the people doing it, and it is an offence under the E-Waste (Management) Rules',
        },
      ],
    },
  },

  'safe-routes-to-school': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The 200 metres outside the gate behaves differently depending on what road runs past it. A ward road, an arterial and a state highway need three different fixes and three different offices.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'The school gate often opens onto a road the school does not control, with signal timings and bus lanes owned by the traffic police and the road engineer separately. Get both in the audit walk on the same morning, or you will hold two meetings that contradict each other.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'School buses, autos and parent cars all queue in the same 200 metres for the same twelve minutes. Staggered dismissal by section and an enforced no-stopping zone at the gate outperform any amount of fresh paint — this is a scheduling problem wearing an engineering costume.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Two-wheelers at speed through unmarked junctions are the dominant risk. Repainted zebras, school-zone signage and one warranted hump do most of the work, and a ward councillor’s discretionary fund covers it without a large proposal.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'A state highway or bypass running past the gate is the deadliest configuration in this blueprint, and it is a PWD or NHAI matter rather than a municipal one. That needs a written speed-reduction and crossing demand with the audit attached — the municipality cannot fix it for you.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Where there is no footpath at all, the walking bus is not a supplement to the engineering — it is the engineering. Clearing the shoulder and cutting back sightline vegetation costs almost nothing and prevents more than signage does.',
        },
        {
          settlements: ['village'],
          text: 'Children walk one to three kilometres through fields or along a canal bund, and the real hazards are an unfenced well, the canal itself, stray dogs and one speeding tractor-trolley. The SMC and gram sabha resolve it; MGNREGS can build the path.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'Children are the reason for this work and the people it must never put in the road. Every count, measurement and marking that happens on a carriageway is adult work — children map, walk and report from the footpath or the compound.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Draw the route you actually walk: where you cross, where you run, where you are frightened. Done on paper in the classroom, it is the most accurate hazard map the audit will get. Children never stand on a carriageway to count traffic',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Walk in the walking bus and hold your assigned position in the line. The bus only works if the order is boring and predictable, and the youngest children learn that in a week',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Paint the mural and the footpath edge inside the school compound while the adults do the road. Same paint, same afternoon, no traffic',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the speed and volume count from behind the compound wall or the footpath, in daylight, in pairs, with an adult present — never from the road edge. Two marked points fifty metres apart and a stopwatch gives you defensible speeds',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Senior students marshal the walking bus routes for the primary sections. A 17-year-old in a high-vis vest is a credible marshal and the primary children copy older students faster than adults',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Photograph the near-miss spots at opening and closing time and assemble the audit document. A dated photo of eleven two-wheelers on a zebra is worth more than three paragraphs of complaint',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Two trained parent marshals per walking-bus route, high-vis vests, fixed pickup points and a fixed departure minute. The bus dies the first week a marshal is unreliable',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Do the audit walk with the traffic constable and the ULB engineer at both peak times, then convert it into a written engineering list with locations. Verbal agreement at a school gate evaporates',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'The ULB or PWD builds humps, signage and the no-stopping zone to specification; traffic police hold peak-hour presence for the first month while the new layout becomes habit. Both are the mandate, not a favour',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund vests, retro-reflective paint and signage — a few tens of thousands, spent in a weekend, visible the following Monday. This is unusually cheap CSR with unusually fast evidence',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Hold the crossing as a warden through the two fixed half-hours. Retired residents are the only people reliably free at 7.45am and 1.30pm every single school day',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Shopkeepers and residents along the route register as known safe doors a child can knock on — no training, no equipment, just being reachable and known to the school',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Walk the youngest of the household to the walking-bus pickup point. It is a five-minute job that grandparents can do daily and working parents cannot',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'This blueprint is paint, vests and a stopwatch. Anything sold here that tracks a child rather than slowing a vehicle is solving the wrong problem, usually on a subscription.',
      rows: [
        {
          text: '**A stopwatch on any phone and a paper tally sheet** — time vehicles across two chalk marks fifty metres apart. That gives you speeds an engineer will accept, without a radar gun or a consultant',
        },
        {
          text: '**Chalk and a ₹200 measuring tape or wheel** — mark the crossing, measure the sightline, record the gate setback. This is the no-device version of the whole audit and it works',
        },
        {
          text: '**Any ₹6,000 Android on a tripod at the gate** — twenty minutes at closing time is the entire evidence base for a hump request. Send the footage to the ULB, never to a public group, and do not publish children’s faces',
        },
        {
          text: '**The IRC school-zone signage and speed-hump specifications** — free to cite in the demand letter. A hump built off-spec is a new hazard that throws two-wheelers, so quote the standard rather than describing a bump',
        },
        {
          text: '**High-vis vests at about ₹120 each and a whistle** — the walking bus’s complete technology stack, and it lasts years',
        },
        {
          text: '**A paper route sheet on the marshal’s clipboard** — names, pickup points, who is absent today. The WhatsApp group is a convenience; the sheet is the record and it works when the network does not',
        },
        {
          text: '**Retro-reflective road paint to IRC specification (₹350–₹600 a litre)** — ordinary emulsion looks identical on paint day and is gone after one monsoon, taking the volunteers’ goodwill with it',
        },
        {
          text: '**Avoid child GPS tracker wristbands and school-tracking apps.** They stream a child’s live location to a company’s servers on a monthly fee and do not slow one vehicle. Fix the road; the road is the hazard',
        },
        {
          text: '**Avoid AI camera speed-detection systems on a per-camera annual licence.** Enforcement is the police’s mandate and the police’s data. A private dashboard that lapses with the grant leaves the school with nothing',
        },
        {
          text: '**Avoid rubber humps bolted down without ULB approval.** Unmarked and off-spec, they throw two-wheeler riders, and the first crash ends the entire programme along with the school’s standing to ask for anything',
        },
      ],
    },
  },

  'community-biogas-unit': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'A digester eats what its locality throws away, and that is a different substance in a mandi, a hostel canteen and a cattle shed. Size to the feedstock you can actually guarantee in the lean month.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Hostels, office canteens, temple kitchens and vegetable markets all clear the volume easily. Under the Solid Waste Management Rules, bulk generators above 100 kg a day must process their own organic waste — that obligation is both the legal lever and the funding argument, so lead with it.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Siting is decided by smell complaints and space, not by engineering. Put the unit at the point of generation, downwind, screened, and take the RWA to a running reference site before proposing anything — a plant approved in principle and blocked in practice is the usual outcome.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'The dependable stream is a temple annakshetra, a cluster of wedding halls, or the mandi. All three are seasonal, so size to the low month — a digester starved for six weeks loses its biology and takes a month to come back.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Municipal vegetable-market and hotel waste is the obvious feedstock and the ULB may fund the unit under Swachh Bharat urban components. Point the gas at the market canteen or a community kitchen so the beneficiary is visible on site.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Cattle dung is a far steadier feedstock than kitchen waste — it does not take holidays. An anganwadi or mid-day-meal kitchen plus the dung of four to six households runs a 2–4 cubic metre unit without any market to depend on.',
        },
        {
          settlements: ['village'],
          text: 'Check the national biogas programme and the block agriculture or KVIC office for the household and community plant subsidy before you accept anyone’s full quotation. Slurry also has a genuine buyer here, which changes the payback arithmetic entirely.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'This unit lives or dies on sorting discipline at the source and a feed log nobody skips. Both are jobs for people who are around every day. Children stay away from the dome, the gas line and the slurry pit — biogas asphyxiates and an open slurry pit drowns.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Police the green bin at the school or hostel canteen — one plastic spoon at a time is exactly how a digester gets ruined. Sorting at source is where this unit succeeds or fails, and children are relentless about it',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Carry the sorted kitchen bucket to the collection point at the gate. To the gate and no further — never into the plant enclosure, never near the pit',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Chart burner hours and daily feed kilos from the operator’s log onto a wall graph. A genuine science project, zero physical risk, and it makes the unit’s performance visible to everyone who walks past',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the two-week waste audit before anything is bought: kilos per day, contamination percentage, and the seasonal dips. Sizing off a guess is the most expensive mistake available in this blueprint',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Train as the second operator at 18 or above — feed discipline, pH strips, manometer reading, and what to do when the flame weakens. Two trained operators, because one always travels',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Find and hold the slurry offtake: gardeners, a nursery, a nearby farm. Slurry piling up shuts down more units than mechanical failure ever does, and nobody plans for it',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Negotiate the tie-up with the canteen, temple or mandi committee, and insist the supplier contract includes commissioning plus one year of maintenance. Units die in year two, not year one',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'Be the daily operator: sorted feed, steady quantity, log book filled the same hour every day. Unglamorous, and the single determinant of whether this works',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Panchayat or ULB gives the siting permission and the route to the national biogas or Swachh Bharat subsidy through the block office. Both are ordinary entitlements, not concessions',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the capex and, more usefully, the first year of the maintenance contract and the operator’s honorarium. Everyone funds an inauguration; nobody funds month fourteen, which is when units are abandoned',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Keep the log book and hold the reference discipline. The job needs somebody present at the same hour daily rather than strength, which is precisely what a retired person can offer',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Where the household keeps cattle, elders usually already handle the dung — this is their existing routine feeding a new outlet, not a new task',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Take the slurry for the kitchen garden. In a village this is the most reliable offtake in the whole system, and it turns a disposal problem into something people queue for',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'A digester is biology in a tank. The instruments that matter cost a few hundred rupees, and the mason-built version can be repaired by the same mason a decade later — which is the whole argument against buying something cleverer.',
      rows: [
        {
          text: '**A pre-fabricated HDPE or FRP digester, ₹45,000–₹1.5 lakh for 25–100 kg a day** — buy it only with installation, commissioning and a one-year maintenance contract, and only after visiting a site that has run past twelve months',
        },
        {
          text: '**A fixed-dome Deenbandhu masonry plant, 2–4 cubic metres, ₹25,000–₹45,000 and subsidy-eligible** — built by a local mason and repairable by one. There is no vendor to lose, which is a specification, not a compromise',
        },
        {
          text: '**A ₹1,500 platform scale and a paper feed log** — the entire monitoring system. Kilos in, burner hours out, one line a day. Works with no device at all',
        },
        {
          text: '**pH strips at about ₹150 a pack and a U-tube water manometer for around ₹300** — the manometer can be built from clear tubing and a plank. Together they warn you the digester is souring days before the flame does',
        },
        {
          text: '**A burner conversion kit, ₹800–₹2,000** — biogas needs a larger jet than LPG. Most complaints that "the gas is weak" are an unconverted LPG burner rather than a failing digester',
        },
        {
          text: '**A weekly soap-water leak check along the gas line** — free, takes four minutes, and is genuinely the only safety instrument this unit needs day to day',
        },
        {
          text: '**A shared handset photograph of the log page each week** — enough backup for anyone’s purposes. No dashboard, no cloud, no login that expires',
        },
        {
          text: '**Avoid IoT "smart digester" monitoring bundled at ₹15,000–₹30,000 a year.** The sensors report to a vendor cloud what the manometer and the flame already tell the operator, and they stop reporting the month the subscription lapses',
        },
        {
          text: '**Avoid any supplier who will not name a running site you can visit unannounced.** The field is full of commissioned-and-abandoned plants; a photograph of a ribbon-cutting is not a reference',
        },
        {
          text: '**Avoid mixed-waste pitches that promise to digest unsorted garbage.** No digester handles plastic and sanitary waste. That proposal is a sorting failure being sold to you as an engineering breakthrough',
        },
      ],
    },
  },

  'rti-help-desk': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The Act is one law nationwide; the fee, the payment mode and the number of PIOs you must know are all local. Addressing the application correctly is most of the desk’s craft.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Corporation ward office, water board, electricity discom, transport authority and police each have their own PIO and their own first appellate authority. A live PIO directory quickly becomes the desk’s most valuable possession — an application to the wrong PIO loses a month, not a day.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Online filing exists for central bodies at rtionline.gov.in and on several state portals. Use it, but keep the paper route open — the applicant who most needs this desk has no email address and no intention of getting one.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'State RTI rules set the fee, usually ₹10, and the accepted mode: court-fee stamp, Indian Postal Order, demand draft or cash at a counter, and it differs by state. Get the mode wrong and the application comes back unanswered rather than refused.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'The PIO is usually physically reachable, so hand-deliver and take a stamped acknowledgement on your copy. A receipt in hand starts the thirty-day clock beyond argument, which is exactly what a postal query later becomes.',
        },
        {
          settlements: ['town', 'village'],
          text: 'The demand here is rarely a corruption case. It is works measurement books, MGNREGS muster rolls, PDS allocation registers and pension lists — much of which Section 4 already requires to be displayed. Half your wins are pointing at that gap.',
        },
        {
          settlements: ['village'],
          text: 'Gram panchayat records are fully askable, and the MGNREGS social audit is a parallel route that is often faster than an application. Run the desk on the weekly haat day, when the people who need it are already in the village centre.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'RTI is a two-evening skill and a thirty-day discipline. The drafting is easy to teach; the part that fails is somebody remembering, week after week, that the clock on application 41 expires on Thursday.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Read the Section 4 disclosure board at the panchayat or ward office and list what is missing or a year out of date. Comparing a list to a wall is work a ten-year-old does well, and it produces a real finding',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Carry the "desk open Saturday, 4pm, library" slips down the street and into the school bags. Publicity is this desk’s oxygen and children distribute it better than any poster',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Train as a drafter. Students learn what is askable, how to address a PIO and how to write a narrow question faster than anyone, and a narrow question is what gets answered',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Own the register and the thirty-day clocks — one phone alarm per application. This is the single job the desk most often loses, and losing it means every filed application quietly expires unappealed',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Turn each reply into a one-page plain-language summary the street can actually read. A scanned forty-page annexure that nobody opens has changed nothing',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Run the table, maintain the PIO directory, and draft the first appeals for silence and stonewalling. The follow-through, not the filing, is what builds the desk’s reputation',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'File your own application about your own street. The desk is a table that helps you write it, not a service you hand your grievance to and wait',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the legal backstop — one lawyer or a state RTI activist on call for second appeals and for anything that draws intimidation. RTI applicants in India have been threatened and killed; this is not a formality',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'A PIO who answers inside thirty days does more for public trust than any campaign, and an appellate authority that hears appeals on schedule does the rest. Both are statutory duties, not discretion',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Hold the table itself. The desk needs the same person at the same hour every week, and retired people are the only dependable answer to that requirement',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Bring the pension, PDS and land-record questions. These are disproportionately elders’ problems and they go unasked because the paperwork moved onto a phone',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Supply the memory: who promised which road in which year, and what the previous estimate said. That is precisely the detail an application must name to get a usable answer',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'The RTI Act prescribes no format. Plain paper, correctly addressed, with the fee in the state’s accepted mode is a valid application — which makes this the one blueprint where the best technology is a register and a postal receipt.',
      rows: [
        {
          text: '**A ₹10 court-fee stamp or Indian Postal Order and a hand-written application on plain paper** — the no-device option, and the primary one. The Act sets no form, so a neat handwritten page is legally complete',
        },
        {
          text: '**Registered post with acknowledgement due, ₹30–₹50** — the AD card proves the date the thirty-day clock started. Cheaper than any dispute it prevents, and it prevents most of them',
        },
        {
          text: '**rtionline.gov.in and the state RTI portals** — free, government-run, and they issue a registration number instantly. Use them where they exist, never as the only route the desk offers',
        },
        {
          text: '**A hardbound register at about ₹80, one row per application** — filed date, PIO, expiry, reply, appeal. Paper survives the volunteer who moves away, which a login on somebody’s laptop does not',
        },
        {
          text: '**Phone alarms on a ₹6,000 Android, one per thirty-day clock** — free, offline, and the whole follow-up system. A shared desk handset works as well as one per volunteer',
        },
        {
          text: '**A shared handset camera to photograph every reply before it enters the folder** — a misplaced file stops being a lost case, and photographing a reply takes ten seconds',
        },
        {
          text: '**Avoid paid "file your RTI online" services charging ₹300–₹1,500.** They submit the same ₹10 application, take a copy of the applicant’s ID, and disappear at the first appeal — which is where the actual work begins',
        },
        {
          text: '**Avoid running the register only inside a WhatsApp group.** Nobody owns it, it cannot be searched on day thirty, and applicants’ names and complaints end up in exported chats on a dozen handsets',
        },
        {
          text: '**Avoid publishing applicants’ names and photographs alongside the wins.** Publish the reply and the outcome; let the applicant decide whether to be named. In some districts that choice is a safety decision',
        },
      ],
    },
  },

  'borewell-recharge-shafts': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The shaft is the same structure everywhere. What changes is how much catchment you still have that is not paved, who owns the land it sits on, and whether the block is already categorised over-exploited.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Rooftop is the only catchment left. Most corporations already mandate rainwater harvesting above a plot size and several offer a property-tax rebate, so the shaft frequently satisfies a bye-law you were already meant to comply with. Never connect road runoff where the drains carry sewage.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Apartment complexes have the roof area and the money but almost no exposed soil. The shaft goes in the setback or the parking margin, and the hydrogeologist’s design pass matters more here precisely because everything around it is paved.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Independent houses with 200–800 square feet of roof each. Eight to ten roofs pooled into one shaft beside a shared failing borewell is the highest-yield configuration in this blueprint, and it splits the cost to a few thousand rupees a household.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Open ground still exists, so surface channels can feed the shaft alongside the roofs. The RWH contractor market is thin here, so budget properly for the hydrogeologist rather than letting a borewell driller design the structure.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Read the CGWB district groundwater report and your block’s safe, semi-critical, critical or over-exploited category before you start. In an over-exploited block, recharge is holding a line rather than restoring one, and saying so early protects the project from disappointment.',
        },
        {
          settlements: ['village'],
          text: 'MGNREGS funds the earthwork under water-conservation works and defunct borewells are everywhere — free pre-drilled recharge points. The gram sabha allots the site, and that resolution is what stops the structure being filled in two years later.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'This is a build followed by a decade of measurement, and the measurement is what convinces the next street. Children stay clear of open shafts and silt traps entirely — an uncovered pit and a child find each other quickly.',
      rows: [
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Plot the monthly water level onto the wall chart from the number an adult calls out. Keeping a chart visibly alive for twelve months is genuine work and it is why the data survives past the first enthusiasm',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Read the school rain gauge every morning through the monsoon. That record is the answer to "it just rained more this year", and it is a child’s job by right',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Clear leaves and litter from the gutter mouth and the yard before the first rain — a ground-level task, with adults doing anything on a roof or near an open pit',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the monthly static-level round with the water-level indicator at every candidate well. It needs consistency rather than strength, and the entire case for this blueprint rests on that dataset',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Map the catchments — roof area per house in square feet, and where each downpipe actually discharges today. Most discharge straight onto a road, which is the finding that starts the conversation',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Take a place on the post-spell silt-trap clearing roster. A clogged trap is a Tuesday chore; a clogged shaft is a failed project and the cautionary tale that stalls the next street',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'Fund a shaft on your own street: ₹30,000–₹60,000 against a re-drill quoted above ₹1 lakh that chases the same falling table. Print both numbers side by side — that comparison does the fundraising by itself',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Build the candidate-well list, get the gram sabha or RWA permission for shared land, and name one maintenance owner per shaft. An unnamed roster is not a roster',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the technical anchor — one hydrogeologist design pass per shaft, no exceptions — and publish the per-shaft cost sheet openly so the next locality does not start from a quotation',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'MGNREGS earthwork, Finance Commission water allocations, and the state groundwater cell’s data. In an Atal Bhujal district the money and a technical cell already exist — use them rather than raising the same amount privately',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Fund the design pass and the first two shafts, then fund the maintenance roster nobody else will. Water security is a standard CSR ask and a costed proposal with a baseline chart does well',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Hand over the defunct borewell in your compound. A dead well is a pre-drilled recharge shaft and the cheapest structure per litre in this blueprint — it takes an elder deciding to give it',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Say where water stood forty years ago, which nala carried what, and which well never once failed. That is siting information no district report contains',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Watch the silt trap through the season. Someone at home who notices it choking on Tuesday saves the shaft that a month of nobody looking would have finished',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'The structure is boulders, gravel and sand — deliberately low-tech, because there is no proprietary filter that beats a correctly graded stack. Spend the money on the design pass and the silt trap, not on instruments.',
      rows: [
        {
          text: '**An electric water-level indicator, ₹1,200–₹3,000 for a 30–100 metre tape** — the one instrument this blueprint genuinely needs. Buy a single unit per Action Circle and share it across streets',
        },
        {
          text: '**A ₹150 plastic rain gauge, or a straight-sided tin and a ruler** — the no-device option. Rainfall logged alongside levels is what answers the sceptic who says the monsoon did it all anyway',
        },
        {
          text: '**A paper level register and one wall chart** — twelve rows a year per well. The chart on the panchayat wall persuades more people than any report that gets emailed and filed',
        },
        {
          text: '**CGWB district groundwater brochures and the India-WRIS portal** — free and public. They give you the block category and the aquifer profile before you pay a single consultant',
        },
        {
          text: '**First-flush diverters at ₹400–₹1,200 and a masonry silt trap** — not optional and not where you economise. The shaft’s working life is exactly the filter’s working life, and a contaminated aquifer is not repairable',
        },
        {
          text: '**Local boulder, gravel and coarse sand** — the media stack is bought from the same supplier as any building sand. Its grading and depth come from the design pass; the material itself has no brand',
        },
        {
          text: '**Any ₹6,000 Android camera** — photograph every media layer as it goes in. When a shaft underperforms in year three, those build photographs are the only diagnosis anybody will have',
        },
        {
          text: '**Avoid sealed "borewell recharge cartridge" kits at ₹15,000–₹40,000.** A proprietary filter housing doing what ₹3,000 of graded media does, replaceable only from the same supplier. Ask what happens when they stop making it',
        },
        {
          text: '**Avoid paying a water diviner to site the shaft.** The shaft goes where the runoff and the depleted well already are, and both are measurable. One hydrogeologist’s day costs less than one wrongly placed pit',
        },
        {
          text: '**Avoid IoT groundwater sensors on an annual subscription.** Upwards of ₹20,000 a year for a reading a ₹2,000 tape gives, streamed to a dashboard that disappears with the grant. Buy the tape and train two people',
        },
      ],
    },
  },
  // ---- batch 5 ----

  'anganwadi-nutrition-boost': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'Every anganwadi runs the same ICDS mandate, but the child who is missing from the register is a different child in a slum tenement than in a hamlet. What changes is who you have to go and find.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'The gap is migrant and construction-site families whose children are never enrolled at all — no ration card at this address, no anganwadi entry. Work with the site contractor and the Urban ICDS supervisor to enrol them where they live now, not where their village is.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Space is the binding constraint — many urban anganwadis run out of a single rented room with no floor for a measuring day. Borrow a community hall for the monthly weighing and keep the centre for feeding.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Mothers here are in paid work with fixed shifts, so a 10am weighing day guarantees absentees. Fix the measuring day to a Sunday or run a second evening slot — attendance, not enthusiasm, is what the growth chart needs.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'The centre usually functions and the worker is known to every household, so the real gap is the follow-up visit after a flagged weight. Name the volunteer per flagged child rather than adding another awareness session.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Local food is cheaper and better here than any purchased supplement — ragi, groundnut, seasonal greens, eggs from the house behind. Build every demo on the weekly haat’s prices, and print them on the recipe card.',
        },
        {
          settlements: ['village'],
          text: 'One worker may cover scattered hamlets, and the far tola gets weighed least. Rotate the measuring day between hamlets, and use the gram sabha and VHSND to fix a calibrated scale — a broken scale silently destroys three years of records.',
        },
        {
          settlements: ['village'],
          text: 'Referral for a severely faltering child means a bus to the NRC, lost wages and childcare for the siblings left behind. Budget the fare and an escort in the plan, or the referral simply will not happen.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'A weighing day is a queue, a register, a plot and a follow-up visit. Every one of those is a job somebody in the locality can hold, and none of them require a degree.',
      rows: [
        {
          ages: ['kids'],
          actor: 'individual',
          text: 'Come to the weighing day without crying — older siblings who make it a normal Sunday do more for attendance than any poster',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Eat the demo food in front of the younger children; a five-year-old finishing a ragi ladoo sells it better than the recipe card does',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Run the play corner that keeps toddlers occupied while their mothers are being taught — a nine-year-old holds that job well',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Plot the growth cards. This is the step that gets skipped, and it is arithmetic on graph paper — train two youths and the chart stops being decorative',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Manage the measuring-day queue and call the register, so the anganwadi worker measures instead of managing a crowd',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Photograph every plotted card at month end as a backup — a register lost to damp or termites takes the cohort’s history with it',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Do the market price survey before each demo, so the recipe is costed at this week’s prices and not last year’s',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Bring the child every single month, including the months the child looks fine — a trend needs points, and the missed months are where faltering hides',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Take one flagged child each and make the follow-up visit within the week — named person, named child, or the list is only a list',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Accompany NRC and PHC referrals in person and confirm the admission happened; an unaccompanied referral completes far less often than the register suggests',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'ASHA and the ICDS supervisor own the clinical call. Volunteers weigh, plot and follow up — they never decide that a child is malnourished',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Grandmothers decide what enters the pot in most joint households. Run the cooking demo for them too, or the mother learns a recipe she cannot cook',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Teach the pre-packet recipes — sattu, ragi malt, groundnut chikki — from memory; this band knows food that costs nothing to relearn',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Sit with the register: elders who have watched three generations know exactly which household stopped coming and why',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'The measurement chain here is scale, board, card, register. Every rupee should go into that chain being accurate, not into an app that plots what a volunteer can plot for free.',
      rows: [
        {
          text: '**A calibrated digital infant scale (₹3,000–₹6,000)** — the single highest-value purchase in this blueprint. An uncalibrated scale does not produce a weak record, it produces a false one. Check it against a known 5kg weight every month',
        },
        {
          text: '**A wooden infantometer / height board (₹2,000–₹4,000)** — length matters as much as weight, and this is the measurement most often skipped because the equipment is missing rather than because anyone objects',
        },
        {
          text: '**MUAC tapes (₹15 each)** — a colour-coded paper strip that any trained volunteer can read. Costs nothing, needs no power, and is the fastest screen for acute malnutrition in a home visit',
        },
        {
          text: '**The printed growth card** — works with no device at all, stays with the mother, and survives when the phone is sold or the volunteer moves away. Paper is the primary record; anything digital is a copy of it',
        },
        {
          text: '**Poshan Tracker (government, free)** — the anganwadi worker’s own official app. Use hers, do not run a parallel system; two registers means two truths and the supervisor believes neither',
        },
        {
          text: '**A ₹6,000 Android camera** — photographing plotted cards at month end is the whole backup strategy. No cloud subscription, no sync tool, just an album the coordinator can hand over',
        },
        {
          text: '**A local-language recipe card, printed** — one side recipe, one side this week’s market cost. Mothers keep it in the kitchen, which is a place no notification reaches',
        },
        {
          text: '**Avoid nutrition apps that ask for a child’s name, photo and address.** A malnutrition record is sensitive data about a named minor. If it must be digital, it lives on the government tracker with its own consent chain, not on an NGO’s spreadsheet in someone’s cloud drive',
        },
        {
          text: '**Avoid donated commercial supplements, RUTF-lookalikes and fortified sachets as the default answer.** They cost more than the food they displace, teach nothing that survives the donation, and stop the day the CSR cycle ends. Clinical products are prescribed by the PHC, not distributed by volunteers',
        },
        {
          text: '**Avoid spring balances and the salter scale with a torn sling.** They read whatever the last person bent them to read, and every child weighed on one enters the record with a fictional number',
        },
      ],
    },
  },

  'coastal-cleanup-system': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'This one genuinely does not apply inland — there is no coastal version of a landlocked town, and pretending otherwise wastes your season. If you are not on a coast, creek or tidal estuary, run the ward waste-segregation or lake-rejuvenation blueprint instead. What follows assumes you have a shoreline.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Mumbai, Chennai and Kolkata coastlines are storm-drain outfalls first and beaches second. The cleanup is a sampling station: your brand audit and drain-mouth map are the evidence a municipal corporation actually responds to. Expect to negotiate with the Coastal Zone Management Authority and the port trust, not just the ward office.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Volunteer supply is the easy part and continuity is the hard part — 200 people come once for the photograph. Cap registration, take a core team of 20 who return monthly, and give the one-off crowd the carrying and weighing, not the sorting.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Municipal lifting is inconsistent, so a beautifully sorted pile that sits for a week becomes the same litter again. Confirm the truck before the cleanup date, in writing, or route everything to a kabadi aggregator you have already paid.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Tourist beaches generate the waste and tourist revenue funds nothing of the cleaning. Get the hotel association and beach shacks to fund gloves and bins as a standing contribution — they have the clearest commercial interest in a clean stretch.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Fishing villages own the shoreline in practice. Derelict net and rope is a large fraction of the weight, and the fishers are the only people who can decide what happens to it — start with the fishermen’s cooperative, never with an outside cleanup drive.',
        },
        {
          settlements: ['village'],
          text: 'No municipal lifting exists at all, so nothing leaves unless you arrange transport. Aggregate three months of sorted recyclable, then pay for one tempo — a monthly cleanup with no disposal route just moves the pile above the tide line.',
        },
        {
          settlements: ['village'],
          text: 'Turtle nesting seasons and fish breeding closures bind the calendar. Clear the schedule with the Forest Department range office; a cleanup that tramples a nesting beach costs more than the litter it removes.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'A cleanup is not one job, it is six: carrying, sorting, weighing, tallying, recording and publishing. Sorting the crowd by what each band does well is the difference between a morning and a system.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Collect above the high-tide line only, in gloves, never near the water and never near glass or medical waste — an adult keeps eyes on the group at all times',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Run the tally sheet at the sorting tarp — calling out categories while an adult weighs is real work and it teaches the whole point of the audit',
        },
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Count the top five brands on the day and say the numbers out loud at the end; children reporting brand counts changes how a crowd hears the result',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Own the brand audit — sort the top categories, log the manufacturer and count. This is the part that turns a cleanup into an upstream campaign',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Map the drain and creek mouths with a phone GPS and photograph each one monthly; the outfall photo set is the evidence a corporation cannot argue with',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Publish the month’s numbers — kilos, categories, brands, hotspots — the same week. A trendline that appears every month builds pressure that a viral post does not',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Take the heavy lanes: waterlogged fishing gear and rope are the hardest carry on the beach and the fittest band should be doing it',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Run safety — tide timing, the no-go zones, the first-aid kit, and the firm rule that nobody handles syringes, sanitary waste or chemical drums without the right gear',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Hold the recycler and kabadi relationship so the sorted material actually leaves, and log separately what the municipality lifted and what it left',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'The ward office and the pollution control board are the audience for the monthly data. One named person carries it to them each quarter, in person',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'A corporate team day is welcome for carrying and funding, on the condition that the brand audit gets published unedited — including their own products if they show up in it',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Hold the weighing station and the master register in a chair under shade. It is the seat of authority in this system, and nobody needs to walk a kilometre of sand to do it',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Fishers who worked this shoreline for forty years can say what the catch and the beach looked like before — that testimony is the baseline no dataset holds',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Sort the light categories — footwear, PET, film — sitting down at the tarp. Sorting is where the data is made, and it needs patience more than mobility',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'The whole system rests on a scale, a tally sheet and a published number. Nothing here should need a subscription, and nothing should stop working when the volunteer with the login moves cities.',
      rows: [
        {
          text: '**A 50kg hanging luggage scale (₹400–₹800)** — the entire measurement apparatus. Weight by category is the number that travels; without it you have a nice morning and no evidence',
        },
        {
          text: '**Printed tally sheets on a clipboard** — works with no device at all, works in sea spray, works when four people are calling categories at once. The paper sheet is the record; the spreadsheet is the copy',
        },
        {
          text: '**Cut-resistant gloves and metal grabbers (₹150–₹400 a pair)** — glass and medical waste are the real injury risk on an Indian shoreline. This is not optional equipment and it should never be the line the budget trims',
        },
        {
          text: '**A ₹6,000 Android with GPS photos** — geotagged drain-mouth photographs, taken from the same spot every month, are the most persuasive municipal evidence available and cost nothing to produce',
        },
        {
          text: '**A shared Google Sheet or a printed monthly one-pager** — the trendline can live on paper stuck at the beach shack and in a public sheet. Anyone should be able to see month 1 to month 12 without asking permission',
        },
        {
          text: '**Marine Litter / brand-audit tally formats (free)** — Break Free From Plastic publishes a brand audit method that is free, offline and internationally comparable. Use a standard format so your data joins a larger record instead of sitting alone',
        },
        {
          text: '**Reusable woven sacks over single-use bags** — buying plastic bags to collect plastic waste is the recurring joke of this sector. Sacks last a season and cost ₹40 each',
        },
        {
          text: '**Avoid drone surveys, AI litter-classification pilots and "smart beach" dashboards.** They cost lakhs, need a pilot or a licence, produce a category count a fifteen-year-old with a clipboard produces free, and the dashboard goes dark the month the grant ends',
        },
        {
          text: '**Avoid platform apps that take your cleanup data behind a login.** If the kilos, brands and hotspots live in a company’s account, you cannot show a five-year trend after they change their pricing — own your sheet',
        },
        {
          text: '**Avoid sponsor-branded cleanups that veto the brand audit.** A plastic manufacturer funding the morning and editing the results is not a partner; the audit is the only part of this blueprint that moves anything upstream',
        },
      ],
    },
  },

  'low-cost-housing-repair': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The homes that flood first are the same everywhere; who owns the land under them is not. Tenure decides what you are allowed to fix, and it is the first thing to establish.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Most target homes are rented rooms or informal-tenure structures, so the tenant cannot authorise a repair and the landlord will not pay for one. Get written landlord consent per home before a single sheet is bought, and prefer repairs that do not raise the rent — a fixed roof has been used as a reason to evict.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Homes are stacked and shared-wall, so one roof cannot be fixed in isolation. Repair by cluster and settle the shared-drain question with all neighbours in the same conversation, or you move the water into the next house.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Skilled masons are available but expensive in the pre-monsoon rush and will not take small jobs. Book the crew six weeks ahead on a package of fifteen homes; a bulk commitment gets a rate a single household never will.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'This is where PMAY-U and state housing schemes are underclaimed rather than unavailable. Screen every household for eligibility first — a repair sprint that also files four sanctioned applications does more than the repairs alone.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Local materials and shramdaan genuinely work here: bamboo, country tile, mud plaster and a family that can carry its own materials. Bulk purchase still saves 15–25%, and the mason’s day rate is the real cost line.',
        },
        {
          settlements: ['village'],
          text: 'PMAY-G, the MGNREGA convergence for plinth and drainage work, and the gram panchayat’s own funds are all live routes. Take the triage list to the gram sabha — a public list is much harder to reshuffle by influence than a private one.',
        },
        {
          settlements: ['village'],
          text: 'Nobody is coming to inspect after the first heavy spell unless you plan the trip. Fix the post-rain snag round into the calendar before the season, with fuel budgeted, or the programme ends at the photograph.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'A repair sprint is a mason’s job surrounded by twenty jobs that are not. Triage, consent, procurement, records and the post-rain check all belong to somebody who never climbs a roof.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Stay off the site entirely while work is on — no roofs, no ladders, no sheet handling. This is the one band with a firm exclusion and it is not negotiable',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Draw the before-and-after picture of your own home for the record book — children document what a leaking roof did to sleep and study in a way no survey form captures',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Photograph every home before, during and after, from the same three positions. The photo set is the audit trail, the CSR report and the next season’s recruiting material',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Apprentice to the mason — waterproofing, sheet fixing and crack repair are paid skills, and a season on the crew is a trade you keep',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the material register: what was bought, what went to which home, what came back. Bulk procurement without a register is how a repair programme loses its reputation',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Do the PMAY, state housing and MGNREGA eligibility screening on the triage list — filling forms is a young person’s job and it can be worth more than the repair',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Walk the triage with an experienced mason and write the one-page assessment per home — roof, walls, plinth, drainage, honestly costed, including what will not be fixed this season',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Agree the package for your own home in writing, including any labour or material you can contribute without hardship — and nobody is asked to contribute what they do not have',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Do the safety brief every morning: ladder footing, no work on a wet roof, no lone worker on a height. A volunteer injured on a charity repair is a catastrophe for the whole programme',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Take the triage list to the ward office or panchayat before you start. Repairs the state should be funding get funded, and your money goes to the homes that fall outside every scheme',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Material funding is the useful CSR contribution here. Untrained corporate volunteers on a roof are a liability — fund the mason’s wage rather than replacing him',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Retired masons and carpenters do the triage better than anyone. Reading a wall crack is forty years of judgement and it needs no ladder',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Hold the local flood memory — which lane took water in which year, and to what height. That map decides the priority order and exists nowhere in writing',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Feed and water the crews and sit with the household while work is on; an elderly resident alone in a house being opened up needs someone there',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Roof repair is one of the few areas where the cheap material is often the right one. The test: can a local mason source it next year without you, and does it survive a monsoon on its own?',
      rows: [
        {
          text: '**Tarpaulin-grade sheets and GI sheet (₹400–₹900 per sheet)** — bought in bulk for fifteen homes at once, the saving is 15–25% against a household buying one sheet at retail. The bulk order is the intervention',
        },
        {
          text: '**Lime and cement crack-filling compound (₹300–₹600 a home)** — a filled plinth crack does more for a monsoon than a new roof does, and it is the cheapest line on the sheet',
        },
        {
          text: '**Bamboo for supports and battens (₹80–₹200 a pole)** — locally sourced, locally repairable, treated with borax where termites are a problem. A mason can replace one next year without any project',
        },
        {
          text: '**A spirit level, a plumb line and a measuring tape (₹500 the set)** — drainage failures are slope failures. A ₹150 spirit level catches the mistake that puts water back into the house',
        },
        {
          text: '**A printed one-page triage sheet per home** — roof, wall, plinth, drainage, cost, decision, signature. Works with no device at all, and the signed sheet is what settles a disagreement in month three',
        },
        {
          text: '**A ₹6,000 Android for before/during/after photos** — the same three camera positions per home. This is the entire monitoring and evidence system, and it needs no app beyond the camera',
        },
        {
          text: '**A shared handset for the crew supervisor** — one phone with the material register and the day’s home list. Everybody does not need a device; the coordinator does',
        },
        {
          text: '**Avoid proprietary waterproofing systems sold on a warranty.** The chemical costs three times a lime-and-cement repair, the warranty needs the company’s own applicator, and neither the product nor the applicator will be in this town in three years',
        },
        {
          text: '**Avoid "modular" or prefab shelter kits pushed by donors.** They arrive complete, cannot be repaired with anything sold in the local hardware shop, and leave a household unable to fix its own home once one panel fails',
        },
        {
          text: '**Avoid asbestos sheeting, even when it is the cheapest thing on the shelf.** It is still sold across India, it is still a lung carcinogen, and putting it over a family that cannot refuse it is a harm you chose',
        },
      ],
    },
  },

  'youth-mental-health-circle': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'The referral end of this system changes far more by place than the circle does. Before the first session anywhere, know exactly who you call and how far away they are — Tele-MANAS (14416) is free and round the clock from any phone, including a feature phone, and iCall (9152987821) runs Mon–Sat 10am–8pm.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Professionals exist but private fees of ₹800–₹2,500 a session put them out of reach, and the government hospital psychiatry OPD means a half-day queue. Negotiate a low-fee slot with two named clinicians in advance and keep a small fee-support fund — an unaffordable referral is not a referral.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Anonymity is the advantage: the circle can meet where nobody attending will be seen by a neighbour. Use it — an unbranded room in a library beats a room with a mental health banner outside it.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Coaching-hub cities carry a specific and severe load — exam pressure, hostel isolation, families who moved for the seat. Approach hostel wardens and coaching institutes directly, and expect institutional resistance to any admission that students are struggling.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Everyone knows everyone, so confidentiality is the whole credibility of the circle. One leak ends it permanently. Meet where attendance carries no label, and never publish a photograph of who came.',
        },
        {
          settlements: ['town', 'village'],
          text: 'The District Mental Health Programme psychiatrist visits the CHC on fixed days — find out which day and build the referral around it. Tele-MANAS covers everything in between, and it costs the caller nothing.',
        },
        {
          settlements: ['village'],
          text: 'Distress here is often spoken as body complaints — headaches, weakness, not sleeping — because there is no local vocabulary for the other thing. Train facilitators to hear it that way rather than to correct the language.',
        },
        {
          settlements: ['village'],
          text: 'Girls may need family permission to attend at all, and a mixed circle can end the participation of exactly the people who need it. Run separate circles where that is the honest local reality, and take the sarpanch and the school into confidence early.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'One line governs every row here: peer facilitators listen, they never diagnose and they never label anyone. Anything touching self-harm or suicide leaves the circle immediately and goes clinical — Tele-MANAS 14416, free and round the clock, or iCall 9152987821, Mon–Sat 10am–8pm.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Under-13s do not belong in this circle — the material and the group are built for 15–25. What kids get instead is a household where an adult asks about the day and does not react to the answer with punishment',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'A separate age-appropriate session on naming feelings and on who to tell if someone hurts you — run by a teacher or counsellor, never by a teenage peer facilitator',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Train as a facilitator: psychological first aid, group facilitation, confidentiality and its limits, and the exact point where peer support stops. Two weekends with a professional trainer, not a video course',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the weekly session — check-in round, one theme, a grounding practice, and never forced sharing. Somebody who comes and says nothing for six weeks is attending correctly',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Never diagnose, never name a condition, never repeat what was said in the room. You are not deciding what is wrong with anyone — you are listening and knowing the number',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'If self-harm, suicide, abuse or a safety risk comes up, the circle stops being the venue that moment. Call Tele-MANAS 14416 with the person, tell the named adult lead, and stay with them — this is not a confidence you keep',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Carry the numbers on paper in your wallet — 14416 round the clock, iCall 9152987821 Mon–Sat 10am–8pm — because the moment you need them is not a moment for searching a phone',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Attend the facilitators’ own debrief every month. People who hold other people’s distress weekly and never unload it stop coming by month four',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Be the named safeguarding lead: one adult, reachable, who takes the escalation call and knows the counsellor, the CHC day and the protocol without looking it up',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the professional partnership — a counsellor or psychiatrist who trains the facilitators, takes the warm handovers, and reviews the circle monthly. Without a real clinician attached, do not start',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Let your child attend without interrogating them afterwards. A parent who demands the contents of the session is the fastest way to end their child’s participation',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'School counsellors, DMHP staff and CHC medical officers make the referral route real. One written page: who is called, by whom, in which situation, including after hours',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Hold the space, not the session — open the hall, sit outside, make the tea. A trusted elder present in the building without listening in gives the circle legitimacy with families',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Grandparents are often the one adult a young person will still talk to. Listening without reporting it back to the parents is the entire contribution, and it is a large one',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Mental health is the sector where the extractive product is most aggressively sold and the free public option is genuinely good. The test: does it cost the young person nothing, does it work on any phone, and does it keep no record that can be sold or leaked?',
      rows: [
        {
          text: '**Tele-MANAS — 14416** — free, government-run, round the clock, available in regional languages, and it works from a feature phone with no data. This is the backbone of the whole referral route and it costs the caller zero',
        },
        {
          text: '**iCall — 9152987821** — TISS-run counselling, Mon–Sat 10am–8pm, free. Useful when someone wants a longer conversation than a crisis line and cannot afford a private session',
        },
        {
          text: '**A printed wallet card with both numbers** — works with no device at all, survives a dead battery, and can be handed to someone who will not ask out loud. Print two hundred; they cost about ₹2 each',
        },
        {
          text: '**A private room and a circle of chairs** — the actual technology of this blueprint. No screens in the room at all, phones in a basket at the door, and a door that closes',
        },
        {
          text: '**A basic ₹5,000 phone kept by the safeguarding lead** — one number the circle knows, answered by a named adult. Not a WhatsApp group, not a rota, one phone one person',
        },
        {
          text: '**A locked paper attendance register with first names only** — no diagnoses, no notes on what anyone said, no photographs. If it leaks, it should reveal nothing beyond who came',
        },
        {
          text: '**The District Mental Health Programme’s CHC visit day** — free psychiatric consultation that already exists in your district and is chronically underused. Find the day, put it on the wall',
        },
        {
          text: '**Avoid AI therapy chatbots.** They are not clinicians, they are wrong precisely at the edges where being wrong is fatal, they miss suicide risk that a trained human hears immediately, and every message typed into one is training data on a named young person’s worst night',
        },
        {
          text: '**Avoid mood-tracking and wellness apps that monetise the data.** A daily log of an adolescent’s mental state is among the most sellable data in existence, the privacy policy permits sharing with "partners", and the subscription outlives the grant only as a bill',
        },
        {
          text: '**Avoid recording sessions, taking photographs, or running the circle over a video call in a shared home.** There is no privacy in a one-room house, and a recording of a disclosure is a permanent risk to the person who made it',
        },
      ],
    },
  },

  'cool-roof-heat-relief': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'A white roof works the same way everywhere; who is under it and who owns it does not. The building stock decides the coating and the tenure decides whether you are allowed to apply it.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'The heat island adds 3–5°C over the surrounding district, and the worst-affected homes are rented tin-roof rooms whose tenant cannot authorise the work. Get landlord consent in writing, and target chawls and top-floor rooms where the afternoon occupant is an infant, an elderly person or a home-based worker.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Cities with a Heat Action Plan — Ahmedabad’s is the template — already have a municipal cool-roof line item and ward-level heat maps. Ask for the map before you survey; it tells you which lane to start in and can fund the coating.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Roof stock is mixed concrete and metal in the same lane, so one product will not do. Lime wash on concrete, acrylic reflective on metal — buying a single drum for both is the commonest way this goes wrong.',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'Application is a paintable skill and there is idle pre-monsoon labour. Train a crew of six and this becomes a small seasonal trade that returns next April without you funding it.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Lime is locally available and costs a fraction of acrylic — ₹1,000–₹2,000 for a small roof against ₹4,000–₹6,000. It needs recoating every year or two, which is fine when the material is in the local market and the skill is in the village.',
        },
        {
          settlements: ['village'],
          text: 'Asbestos and tin roofs on kaccha houses are the hottest and the most fragile — an adult standing on one goes through it. Coat from a ladder and a plank walkway, never by walking the sheet, and check load-bearing before anyone climbs.',
        },
        {
          settlements: ['village'],
          text: 'Route it through the gram panchayat and the MGNREGA works list where possible, and time it around the harvest — a crew that is in the field in April is not on a roof in April.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'The roof work is a trained crew’s job. The survey, the thermometers, the priority list and the daily heat check on vulnerable neighbours are everybody else’s, and they matter as much.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'Read the indoor thermometer at 3pm every day and write the number on the chart on the wall — a reliable daily reading from a ten-year-old is the whole measurement system',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Nobody under 18 goes on a roof, and no child is present during coating. The exclusion is absolute — tin and asbestos roofs fail without warning',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Join the application crew for a paid season — surface cleaning, crack filling, two coats at the right thinning. It is a real trade and it comes back every April',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Run the baseline survey: a week of afternoon indoor readings across candidate homes and two control homes, before anything is coated. Skip this and the result is testimonials, not degrees',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Log every roof — area, coats, date, product — for the recoat calendar. The second year is when this fails, because nobody wrote down which roofs were done',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Publish the before/after per home at the end of the hot weeks. Two to five degrees, measured against the controls, is what recruits the next lane',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Build the priority list honestly: infants, bedridden and elderly residents, pregnant women, and anyone home through the afternoon. Not the loudest household, and not the most accessible roof',
        },
        {
          ages: ['adults'],
          actor: 'family',
          text: 'Clear the roof and clean the surface before the crew arrives — a family’s two hours of preparation is a third of the crew’s time on that home',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'Where a Heat Action Plan exists, the ward can fund the coating outright. Take the survey and the thermometer data to the ward office — a costed list of the hottest homes is a fundable document',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Bulk coating material is the right CSR ask. A drum of acrylic covers several homes and the money does not need to touch anyone’s wage bill',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'You are the primary beneficiary, not a bystander — over-60s die of heat at rates nobody else does. Being in the first ten homes is the correct claim to make',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Run the afternoon check-in call round during heatwave days: a two-minute call to every elderly resident living alone, every day the temperature crosses the threshold',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Teach the low-tech relief that predates air conditioning — wet khus curtains, cross-ventilation timings, when to open and when to shut. It costs nothing and it stacks on top of the coating',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'This is a bucket of white paint and a thermometer. Anything more expensive should have to prove it beats those two, and almost nothing does.',
      rows: [
        {
          text: '**Lime wash with a fixative (₹1,000–₹2,000 a small roof)** — the cheapest working option on concrete, locally available in every town, recoated annually by anyone. Low cost is the point: a repeatable ₹1,500 beats an unrepeatable ₹15,000',
        },
        {
          text: '**Acrylic reflective coating (₹3,000–₹6,000 a home)** — lasts three to five years and holds better on metal. Worth it on tin roofs where lime will not adhere well',
        },
        {
          text: '**A basic indoor thermometer (₹150–₹300 a home)** — the entire evidence base. One per treated home, one per control home, read at the same hour daily. This is what separates the blueprint from a good feeling',
        },
        {
          text: '**A paper wall chart for daily readings** — works with no device at all, is filled in by whoever is home, and produces a season-long record that no app would have retained past week two',
        },
        {
          text: '**Crack-filling compound and a wire brush (₹300–₹600 a roof)** — coating over an unprepared surface peels within one monsoon. The preparation is most of the durability',
        },
        {
          text: '**A ₹6,000 Android for roof photos and the log** — before, after and one shot at the end of the season. Also the whole recoat calendar, kept as a spreadsheet or a notebook photograph',
        },
        {
          text: '**Rollers, brushes, a ladder and a plank walkway (₹4,000 the kit, shared across the ward)** — one kit serves every crew. Nobody buys their own, and the plank is what keeps a person out of a fragile roof',
        },
        {
          text: '**Avoid thermal-imaging surveys, IoT temperature sensors and smart-city heat dashboards.** A ₹200 thermometer and a wall chart produce the same decision. The sensor network needs a SIM, a platform fee and someone to renew it, and it goes silent when the grant does',
        },
        {
          text: '**Avoid branded "nano-ceramic" and imported cool-coat products with unverified claims.** They cost five to ten times lime, cannot be bought in the local hardware shop next season, and the household is left unable to maintain its own roof',
        },
        {
          text: '**Avoid donated air-conditioners and coolers as the answer.** They shift the cost to a monthly electricity bill the household cannot carry, fail exactly during a load-shedding heatwave, and push heat back out into the same lane',
        },
      ],
    },
  },

  'textile-waste-upcycle': {
    'settlement-adaptation': {
      v: 1,
      intro:
        'Two things vary by size of place: how much cutting waste there is to collect, and who will buy the finished bag. Get both right before buying a machine.',
      rows: [
        {
          settlements: ['mega-city'],
          text: 'Supply is effectively unlimited — export-garment units and boutique clusters discard by the truckload — and so is competition. Differentiate on a named local story and a consistent product rather than on price, and sell into offices, corporate gifting and society bazaars where a ₹250 bag is a normal price.',
        },
        {
          settlements: ['mega-city', 'large-city'],
          text: 'Workspace rent is the line that kills the unit. Negotiate space inside an existing SHG federation building, a community hall or a school after hours before you sign a commercial rent — the machines cost less than a year of it.',
        },
        {
          settlements: ['large-city', 'small-city'],
          text: 'Tailoring clusters are dense and the tie-up is easy, but so is being undercut by cheap imported bags. Compete on bulk orders — shops, offices, wedding favours — where a repeatable 200-piece order beats retail margin',
        },
        {
          settlements: ['small-city', 'town'],
          text: 'The weekly market is the whole sales channel and it is enough to start. Price at what that market pays, and let the plastic-free market crowd be the first standing order rather than an online store you cannot fulfil.',
        },
        {
          settlements: ['town', 'village'],
          text: 'Cutting supply from ten to fifteen tailors may be thin, so add old sarees, quilting scrap and household cloth into the stream — heavier scrap becomes mats and quilts, which sell better locally than pouches anyway.',
        },
        {
          settlements: ['village'],
          text: 'Power cuts break a production schedule, so plan around them or budget for treadle machines and an inverter. Route the unit through the SHG and the block NRLM office — machines, working capital and the bank linkage all exist there.',
        },
        {
          settlements: ['village'],
          text: 'The local market cannot absorb the volume, so the unit lives or dies on a buyer in the nearest city. Fix that offtake relationship before hiring the fourth machine, not after.',
        },
      ],
    },
    'age-participation': {
      v: 1,
      intro:
        'This is a business, so the roles are business roles — supply, production, costing, sales, records. Volunteering does not run it; wages do. Everything below is paid work or support around paid work.',
      rows: [
        {
          ages: ['kids'],
          actor: 'family',
          text: 'No child works on a machine or in the unit. This is a workplace with wages, and putting children in it is exactly the thing the unit must not become',
        },
        {
          ages: ['kids'],
          actor: 'community',
          text: 'Sort scraps by colour at a school activity session, or design the product tag and the stall board — creative work adjacent to the unit, not production inside it',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Build the costing sheet — cloth, thread, machine time, wage, reject rate, price. Most units fail because the price was guessed, and this is a spreadsheet a twenty-year-old can hold',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Photograph the products properly against a plain cloth in daylight and run the catalogue. Bad photographs cost more sales than bad stitching does',
        },
        {
          ages: ['youth'],
          actor: 'individual',
          text: 'Do the weekly collection round from the tied-up tailors, sorted by fabric type at pickup — sorting at the source saves hours at the table',
        },
        {
          ages: ['youth'],
          actor: 'community',
          text: 'Handle the bulk-order conversations with shops, offices and wedding planners; a repeat 200-piece order is worth more than a month of stall sales',
        },
        {
          ages: ['adults'],
          actor: 'individual',
          text: 'Stitch as paid members of the unit, on a wage agreed per piece or per day and paid on a fixed date. The wage schedule is the product this blueprint is really making',
        },
        {
          ages: ['adults'],
          actor: 'community',
          text: 'Run quality control — patterns, stitching standards, and the reject decision. A rejected piece costs more in reputation than in cloth, and someone has to be willing to say no',
        },
        {
          ages: ['adults'],
          actor: 'ngo',
          text: 'Hold the SHG bank linkage and the working capital. The gap between production and payment is where small units die, and bridging it is the most useful outside role',
        },
        {
          ages: ['adults'],
          actor: 'csr',
          text: 'Buy the output rather than donating machines. A standing order for office bags or wedding favours is worth more than a one-time equipment grant, and it does not distort the costing',
        },
        {
          ages: ['adults'],
          actor: 'government',
          text: 'NRLM, the block SHG federation and the district industries centre carry machine subsidies and skill funds that this unit already qualifies for — file for them in month one',
        },
        {
          ages: ['seniors'],
          actor: 'individual',
          text: 'Hand-finishing, quilting and patchwork are this band’s trade, and they command a higher price than machine work. Older women often stitch better than the machines do',
        },
        {
          ages: ['seniors'],
          actor: 'community',
          text: 'Teach the patterns. Katha, quilting and applique are being lost one household at a time, and they are the only real differentiation this unit has against an imported bag',
        },
        {
          ages: ['seniors'],
          actor: 'family',
          text: 'Mind the young children of the women working the shift. Childcare is the constraint on whether a mother can take the wage at all',
        },
      ],
    },
    'appropriate-technology': {
      v: 1,
      intro:
        'Buy the machine second-hand, keep the register on paper, and be very careful about anyone who wants to put your unit onto their platform. The costing sheet is the most important technology here.',
      rows: [
        {
          text: '**A used domestic sewing machine (₹3,000–₹6,000)** — Usha or Singer, serviceable by a mechanic in any town, spares available forever. Buy used for the first six months; the order book decides whether machine number five is justified',
        },
        {
          text: '**A treadle machine (₹5,000–₹8,000)** — works with no power at all, which in a load-shedding block is not nostalgia but production continuity. Keep at least one in the unit',
        },
        {
          text: '**A paper costing and order register** — cloth, thread, machine time, wage, rejects, price, payment date. Works with no device at all and is the single document that decides whether the unit is profitable',
        },
        {
          text: '**A ₹6,000 Android for product photos** — plain cloth background, daylight, no filter. The whole catalogue, and it doubles as the WhatsApp order channel for bulk buyers',
        },
        {
          text: '**A shared handset for the unit** — one number that buyers call and that carries the order list. Individual members do not need phones for this to work',
        },
        {
          text: '**A hand-cranked or manual cutting table setup (₹2,000–₹4,000)** — a cutting table with a straight edge and good light improves consistency more than a better machine does',
        },
        {
          text: '**UPI on the shared handset (free)** — direct payment from the buyer to the unit’s account, no gateway fee, no settlement delay. Works on the cheapest Android and needs no merchant contract',
        },
        {
          text: '**Avoid marketplace platforms that take 20–30% commission and own the customer.** A margin that thin cannot carry it, and after two years the buyer relationship belongs to the platform, not to the women who stitched the bag',
        },
        {
          text: '**Avoid subscription inventory, POS and "artisan management" software.** A paper register does it, the fee is a monthly deduction from a wage pool, and the data leaves with the vendor when the grant that paid for it ends',
        },
        {
          text: '**Avoid buying an industrial machine or an embroidery machine in year one.** It eats the entire working capital, needs a technician the town does not have, and sits idle until an order book exists that nobody has built yet',
        },
      ],
    },
  },
};
