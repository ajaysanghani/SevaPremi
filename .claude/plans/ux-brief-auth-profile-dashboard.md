# UX Brief — Sign-up · Login · Onboarding · Profile-Location-on-Map · Dashboard · Invite & Earn

> **Purpose.** A self-contained design brief to drive `/frontend-design`. Hand any one section to the skill at a time (it builds real components best one surface per pass). Grounded in the SevaPremi design system, tokens, primitives, and existing code. Authored 14 Jun 2026.

## Locked decisions (from founder)

1. **Auth = passwordless.** Email **magic-link** + **Google OAuth** only. No passwords anywhere. (Removes today's password field and `/reset-password`.)
2. **Onboarding asks intent.** A persona/intent picker ("How do you want to help?") replaces the silent `personas = ['sevapremi']` default. This is what finally lights up the persona-aware CTA engine.
3. **Dashboard = hybrid "act + impact."** Top half = what to do next (persona- & locality-shaped). Bottom half = your impact (points, contributions, invites).

---

## 0. The product in one breath + art direction

SevaPremi ("lover of seva / selfless service") is a problem-resolution platform for India: neighbours surface local problems, ideas become expert-verified solution templates, small Action Circles execute, and impact becomes a story. It runs on three layers — **Intent** (personas drive CTAs), **Trust** (authority badges + endorsements), **Action** (engines).

**The feeling we are designing for: rooted, warm, credible, hopeful — civic trust at human scale.** Not generic SaaS, not startup-neon, not AI-purple-gradient. Think _khadi cloth and saffron sun_ — earthy, Indian, tactile, dignified. Every screen should feel like it was made by people who care about a place, for people who want to help their place. Warmth (Fraunces serif, khadi surfaces) balanced by credibility (clean Inter body, generous whitespace, restrained color).

**Avoid:** glassmorphism for its own sake, neon gradients, drop-shadow soup, dark-mode-by-default, stock-photo gloss, jargon. **Reach for:** warm off-white (khadi) section bands, a single confident accent per surface, large legible type, generous tap targets, micro-delight on success moments (a pin landing, a link copied, a first contribution).

---

## 1. Non-negotiable design-system guardrails

These are fixed. Design _within_ them — that constraint is what makes the output feel native, not bolted-on.

### Tokens (CSS vars → Tailwind). Use these, never raw hex.

- Surfaces: `bg-surface` (#FFF), `bg-surface-raised` (#FFF cards/header), `bg-surface-sunken` (**khadi #FAF6EE** — the signature warm band).
- Text: `text-ink` (#14181F), `text-ink-muted` (#55555F).
- Brand/intent: `text-primary`/`bg-primary` (**teal #176865**), `accent-terracotta` (#C45A3A), `accent-saffron` (#E37633), `accent-indigo` (#1E2A5E), `success` (emerald-700), `danger` (red-600).
- Lines/focus: `border-border`, focus `ring`/`outline-ring` (**saffron #E37633**, 2px @ 2px offset).
- WhatsApp: `bg-whatsapp` / `hover:bg-whatsapp-hover` (#25D366) — use only for the WhatsApp share action.
- Opacity-composable: `rgb(var(--token) / <alpha>)`.

### Type

- `font-display` = **Fraunces** (warm serif) — emotional/section headers only. `font-sans` = **Inter** — everything else.
- Scale: `text-display(-lg)` heroes, `text-title(-lg)`, `text-heading(-lg)` section heads, `text-subhead`, `text-body`, `text-meta`.

### Primitives — **reuse before you invent** (`@sevapremi/ui`)

`Button`/`buttonVariants` (variant: solid|outline|ghost|link × tone: primary|terracotta|saffron|indigo|success|danger × size: sm|md|lg, 44px min-height), `Card`/`CardMedia`, `Chip` (18 tones), `SectionHeader` (tick-bar + Fraunces + action slot), `Rail` (scroll-snap carousel), `EmptyStateCoach` (dashed box + persona coaching CTA), `Stepper` (use for onboarding progress), `ReactionBar`, `EntityMiniCard` (problem|circle|mission|event|org|member), `HubSectionHeader`, `ShareBar`, `StickyActionBar` (mobile bottom action, sits above `MobileBottomBar`). `HelpAnchor` exists but is **disabled** (pilot) — render terms as plain text for now.

> On router links use `buttonVariants({...})` className; wrap `<Button>` only around real `<button>`s. **Replace the dashboard's raw `rounded-2xl border ... bg-white` divs with `<Card>` / `<SectionHeader>`** for consistency.

### Engineering rules the design must respect

- **Mobile-first ≥360px.** Tap targets ≥44×44. Sticky bottom action bar; coexist with `MobileBottomBar` (Home/Search/New/Settings/Profile) via `StickyActionBar` offset. Never `hidden md:block` to drop content.
- **WCAG 2.1 AA.** Contrast ≥4.5:1, full keyboard nav, visible saffron focus ring, `axe-core` clean, `aria-live` for async states.
- **RSC by default**, client only when interactive. Mutations via **Server Actions**; forms = **React Hook Form + Zod** (today's auth forms use raw `useState` — fix that). Public reads via `/api` route handlers (no writes).
- **Icons:** `lucide-react` only. **Images:** `next/image` only (Supabase Storage public / signed URLs private). **Motion:** `tailwindcss-animate` + native **View Transitions**; `motion-one` only for spring physics. **No Framer Motion.** **No inline styles** — Tailwind classes only.
- **Persona-aware:** every route exports `personas: PersonaKey[]`; CTAs resolve through `apps/web/lib/cta/registry.ts`. Empty states ship persona-shaped coaching copy (HR11).
- **PII (HR10):** precise `lat/lng` is PII — owner/editorial see raw; public sees `*_safe` views coarsened via `redact_coord` (~1.1km). i18n postponed (en only).

### Voice & microcopy

Warm, plain, second-person, India-English. Encouraging not corporate. Verbs over nouns ("Solve a problem near you," not "Problem submission"). Every empty state coaches the next step. Never blame the user in errors; offer the fix.

---

## 2. FLOW A — Sign-up / Login (passwordless)

**Today:** `/login` (email+password+Google), `/join` (3-step email→username+password→check-email), `/reset-password`, `/auth/callback`. Raw `useState`. **Target:** one warm, passwordless doorway.

### A1. The doorway (`/login` and `/join` converge)

Because magic-link is identical for new and returning users, collapse to **one entry screen** (keep both routes as aliases; `/join?ref=` must still capture referral).

- **Above the field — the promise, not a logo dump.** A compact Fraunces line ("Join your neighbours solving what's broken — near you.") + one-line subhead. On a khadi (`surface-sunken`) panel on the left/top; the form on `surface`.
- **Primary:** big email input (`type=email`, `inputmode=email`, `autocomplete=email`, label always visible) → **"Send me a magic link"** (solid primary, 44px+, full-width mobile).
- **Secondary:** **"Continue with Google"** (outline, Google mark via lucide or brand asset). Divider "or".
- **Referral context:** if `?ref=<username>`, show a warm strip — "_{Name}_ invited you to SevaPremi" + their avatar (reuse the OG-image lookup). Reassures and lifts conversion.
- Footer: tiny "We'll never share your email. No password to remember." + links to terms/privacy.

### A2. "Check your inbox" state (the make-or-break screen)

After submit → **do not navigate away abruptly**; transition (View Transition) to a confirmation card:

- Big mail-open lucide icon, "Check your inbox" (Fraunces), "We sent a sign-in link to **{email}**."
- **Open-mail deep links** (Gmail / Outlook / Apple Mail) as outline buttons — removes the "where's my email" friction on mobile.
- **Resend** button with a **30–60s cooldown**, countdown announced via `aria-live="polite"`.
- "Wrong email? **Change it**" → returns to A1 with the field focused.
- Quiet help line: "Link not arriving? Check spam, or try Google."

### A3. Returning via link → `/auth/callback`

- Existing callback already exchanges code + attributes referral. Add the **new-user fork**: if the profile has **no username yet**, route into Onboarding Step 0 (claim handle); else honour `next` / land on `/dashboard`.

### States to design

idle · submitting (button spinner, field locked) · sent (A2) · resend-cooldown · error: invalid email (inline), rate-limited ("Too many tries — wait a minute"), Google-cancelled, expired/used link (a dedicated `/auth/callback` error → "That link expired. Send a fresh one." with one-tap resend).

### A11y

Focus moves to the confirmation heading on send; resend timer + errors via `aria-live`; the whole flow keyboard-only; Google button has an accessible name; no color-only error signalling.

---

## 3. FLOW B — Onboarding (intent picker added)

**Today:** `/welcome` 4-step wizard (categories → 5-slide tour → locality → save) that **auto-sets `personas=['sevapremi']`**. Middleware sends persona-less users here. **Target:** a short, warm, momentum-building first run that _asks intent_ and _captures location on a map_. Use `<Stepper>` for progress. Each step skippable except handle; "Skip" never feels punitive.

**New step order:**

### Step 0 — Claim your handle _(new users only)_

- `@username` with **live availability check** (reuse the `profiles` uniqueness query from today's join form; debounce; green check / red taken). Display name. Optional avatar (next/image + Supabase storage).
- Rules surfaced gently: 3–20 chars, letters/numbers/`_-`. This is identity — make it feel like staking a small claim, not filling a form.

### Step 1 — **Intent: "How do you want to help?"** ⭐ (the new heart)

- Warm, tappable **cards** (not a dropdown), **multi-select**, each with a lucide icon + one-line "what you'll do." Everyone keeps `sevapremi` as the base; selections add personas and set the default persona = first chosen.
- Mapping (write to `profiles.personas`, validated against `persona_definitions`):
  - **Solve & lead local problems** → `leader`
  - **Lend my skills & expertise** → `expert`
  - **Fund causes & donate** → `donor`
  - **Rally & mobilise neighbours** → `connector`
  - **Amplify & spread the word** → `influencer`
  - **Design & build solutions** → `innovator`
  - **Just exploring for now** → (base `sevapremi` only; clears others)
- Copy under the grid: "You can be more than one. Change this anytime." Selecting ≥1 should visibly _promise_ what unlocks ("You'll see 'Propose a mission' near you").

### Step 2 — **Location on the map** ⭐ (see Flow C for the full component)

- Heading "Where do you serve?" Primary CTA **"Use my current location"** → GPS → pin on MapLibre map → reverse-geocode → "You're near **{label}** — looks right?" confirm. Search + tap-to-adjust as fallbacks.
- A calm, friendly **privacy reassurance** inline (not fine print): "We only ever show your _area_ publicly — never your exact spot." (Backs HR10 / `redact_coord`.)
- Saves primary locality + a precise `profile_places` row (`is_primary`, `lat/lng`).

### Step 3 — What you care about

- Reuse today's category chips + tag search (`/api/tags/search`). Pre-suggest categories that match chosen intent + locality.

### Step 4 — Land, don't dead-end

- Replace the generic "Get Started" with a **persona-shaped springboard**: "Here's where to start, {name}" + 2–3 first actions pulled from the CTA registry for their new personas, scoped to their locality (e.g., leader → "Propose a mission in {locality}"; donor → "Fund a mission near you"; connector → "Invite 3 neighbours"). Then → `/dashboard`.
- Keep the 5-slide platform tour as an **optional** "Take the 2-min tour" link, not a mandatory step (it currently pads the flow).

**Server action** (`saveWelcomeProfile`): now persists chosen personas (not the silent default), primary locality, the precise primary place, category/tag follows. Emit `onboarding_completed` with persona set.

---

## 4. FLOW C — Location capture on the map (reusable component)

**The core ask.** Today profile-edit "Where" (`/u/[username]/edit` → `WhereStepContent` / `LocalitySearch`) is **search-only**, and `profile_places.lat/lng` are saved **null**. Yet a full GPS + MapLibre + reverse-geocode picker already exists (`components/location-picker.tsx`, `location-map.tsx`), `maplibre-gl@5.24` is installed, and `/api/geocode/reverse` + `/api/geocode/search` (Nominatim, India-scoped) are live. **This is mostly a wiring + UX job, not a new build.**

Design **one reusable `LocationCapture`** used in both Onboarding Step 2 and Profile-edit Where:

### Modes (in priority order)

1. **"Use my current location"** (primary) → `navigator.geolocation.getCurrentPosition` → map flies to the point, drops a draggable **brand-teal pin** → `/api/geocode/reverse` → caption "You're near **{label}** · {breadcrumb}". Confirm.
2. **Search** (existing `/api/geocode/search` for precise places, `/api/localities/search` for known localities) → result list → drops pin.
3. **Tap / drag on map** to fine-tune the pin (the map already emits `onPick(lat,lng)`).

### The map itself

- A rounded `Card`-framed MapLibre canvas (OpenFreeMap tiles via `NEXT_PUBLIC_MAP_TILES_URL`), zoom/compass control, smooth fly-to, motion-safe. Marker uses the brand token. Min height that works at 360px without dominating the step.

### Multiple places (profile-edit)

- Upgrade today's `PlacesPanel`: each place = kind selector (home / work / native / serve / other), title, **primary star**, **public/private toggle**, and now a map pin. Add/edit/delete via existing server actions — extend them to persist `lat/lng`.

### Privacy as a designed trust moment (HR10)

- A small, warm explainer near the toggle: public places show only a **coarsened ~1km area** (`redact_coord`, `profile_places_safe`), never the exact pin; private places are owner-only. Make this _reassuring_, not legalese. This is a credibility win — design it as such.

### States

permission-prompt · permission-denied ("No problem — search or tap the map instead") · locating (skeleton + spinner) · located/confirm · geocode-failed ("Couldn't name that spot — you can still save it") · offline/tiles-failed (graceful: keep search). All announced via `aria-live`; map keyboard-operable or paired with the search fallback for keyboard users.

---

## 5. FLOW D — Dashboard (hybrid: act + impact)

**Today:** `/dashboard` = vertical stack (welcome + SevaPoints card + Invite&Earn card + activity-meter ring) using raw bordered divs; sidebar sub-pages **Contributions / RSVPs / Circles / Endorsements / Settings are all stubs.** **Target:** a hybrid command-center that pays off the intent picker, scoped to the user's locality, built from primitives.

### Layout

- Mobile: single column, `space-y` sections, `MobileBottomBar` + a contextual `StickyActionBar` ("Report a problem near you").
- Desktop (lg+): keep the left sidebar nav; main column 2-up grids where density helps.
- Every section = `<SectionHeader>` + `<Card>`s. Kill the raw `rounded-2xl border` divs.

### Zone 1 — Greeting band

- "Welcome back, {display name}" (Fraunces) + locality chip + one warm status line ("**3 problems** near **{locality}** need a hand"). If location unset → inline nudge into Flow C.

### Zone 2 — ACT (top, persona- & locality-shaped, via CTA registry)

- **"Near you"** — a `Rail` of `EntityMiniCard`s (problems / missions / events) for the user's locality.
- **"Your next step"** — 2–3 cards from the CTA registry for the user's personas (leader → propose/adopt; expert → verify; donor → fund; connector → invite/mobilise; innovator → build template; influencer → amplify). This is the visible reward for Step 1.
- **"Continue"** — circles joined, upcoming RSVPs, drafts. These **surface the stub sub-pages' content inline** instead of hiding it behind empty pages.
- Each empty → `EmptyStateCoach` with persona-shaped copy + a real CTA.

### Zone 3 — IMPACT (below)

- **SevaPoints** — balance + a tiny trend/sparkline + "how to earn more" (honest: points are recognition, **not** redeemable for the ₹365 membership — respect HR6, never imply cash).
- **Invite & Earn** — promoted entry to Flow E (link + copy + WhatsApp + stat trio).
- **Your contributions** — problems reported, ideas, endorsements, stories (fills the Contributions stub).
- **Today's activity** — keep/refine the existing `DashboardActivityCard` meter ring (used/limit, tier-aware nudge).

### The 5 sub-pages (give them real shape — "complete" means no dead ends)

- **Contributions** — tabbed list (problems / ideas / templates / stories) with status chips.
- **RSVPs** — upcoming/past events, calendar add.
- **Circles** — circles joined/led, role, activity.
- **Endorsements** — received/given, with evidence.
- **Settings** — account (email, sign-out, delete), **personas re-pick** (the intent cards again), privacy/location, notifications.

---

## 6. FLOW E — Invite & Earn (affiliate)

**Today:** works end-to-end (`/join?ref=<username>` → cookie → +10 points on signup), shown as a basic card on dashboard + profile. Single-level (no MLM). Missing: history, leaderboard, richer sharing. **Target:** a confident, shareable, India-on-the-ground surface (dashboard card → full view).

- **Hero:** your link, one-tap **Copy** (reuse `CopyButton`), **WhatsApp share** (`bg-whatsapp`), and a **QR code** (huge for in-person mobilisation at events/melas). Personalized OG image already exists — mention in share sheet.
- **Stats trio:** link clicks · joined · points earned.
- **Referral timeline (new):** who joined & when (privacy-safe: handle/first name + avatar), points credited per join.
- **Milestones (honest gamification):** "Invite 5 → unlock a recognition badge." Recognition/points only — **never** money or membership discount (HR6). Badges tie into the trust layer.
- **Optional / confirm:** locality-scoped leaderboard ("Top inviters in {locality}") — flag as a decision (privacy + competitive tone).
- Empty state coaches first share ("Invite your first neighbour — paste this in your building's WhatsApp group").

---

## 7. Reuse vs. build

| Reuse as-is                                                                                                                                                                                                                                    | Extend                                                                                                                                                                   | Build new                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`/`buttonVariants`, `Card`, `Chip`, `SectionHeader`, `Rail`, `EmptyStateCoach`, `Stepper`, `EntityMiniCard`, `ShareBar`, `StickyActionBar`, `CopyButton`, `DashboardActivityCard`, OG-image route, geocode APIs, MapLibre `LocationMap` | Auth forms → RHF+Zod + magic-link; `saveWelcomeProfile` → personas+precise place; `PlacesPanel`/place server actions → persist `lat/lng`; dashboard → primitives + zones | `LocationCapture` (composes existing map+GPS+geocode); Intent-picker cards; "Check your inbox" screen; persona springboard (Step 4); Invite timeline + QR; real sub-page templates |

---

## 8. What "world-class" means here (success criteria)

- A first-timer goes from link → signed in → located on a map → intent chosen → standing on a dashboard that already knows what they can do — in **under 90 seconds**, on a 360px phone on 4G.
- Zero passwords, zero dead-ends, zero empty screens without coaching.
- It _feels_ like SevaPremi — khadi-warm, credible, Indian-civic — not a template.
- LCP <2.5s (India 4G), `axe` clean, fully keyboard-navigable, Lighthouse budget intact.
- The intent picker visibly changes the dashboard (persona payoff is obvious).
- Location privacy reads as _reassurance_, earning trust at the riskiest data moment.

---

## 9. Open decisions to confirm (don't block design; flag in output)

1. **Username for Google sign-ups** — auto-suggest from Google name then let them edit in Step 0? (Recommended.)
2. **Drop `/reset-password`** entirely now that passwords are gone, or keep as a redirect for old links? (Recommend redirect → magic-link for a release or two.)
3. **Leaderboard** in Invite & Earn — ship, or hold on privacy/tone grounds?
4. **Tour** — keep the 5-slide platform tour as an optional link (recommended) vs. remove.
5. **Existing password users** (if any in prod) — one-time migration email to magic-link.

## 10. Out of scope

i18n (en-only, postponed) · `HelpAnchor` content (disabled in pilot) · phone-OTP (not chosen) · payments/membership checkout · admin dashboards · MLM/multi-level affiliate · points→cash redemption (HR6).
