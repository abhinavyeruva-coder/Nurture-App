# Nurture — Project Context for Claude Code

## What this app is

Nurture is a mobile-first habit tracker where consistency grows a living thing. The user picks a habit, picks a living thing (plant, creature, or landscape — currently a plant), and checks in daily through a short AI conversation. The plant grows from showing up. The plant gets vibrant and develops deep roots from honest reflection. The healthiest plant belongs to users who do both.

This is NOT just a streak app. It's a self-awareness tool disguised as a habit app.

## Core design philosophy

- One habit at a time, max two. Never let users add many habits. Constraint is a feature.
- Floor effort = 2 minutes, two short answers. Always. No forced depth.
- Optional depth. The AI may offer one follow-up question if the user wrote something meaningful. Users can skip.
- No "free pass" rewards for missing. Honesty is rewarded through reflection-driven plant vitality, not through reduced accountability.
- No shame on No days. Confirmation copy stays warm and non-judgmental.

## Visual style — locked in

- Aesthetic: Organic Biophilic
- Use UI/UX Pro Max skill (installed at `.claude/skills/`)
- Use shadcn/ui components
- Color palette: deep forest greens, warm creams. No generic blues, no AI purple gradients.
- Fonts: Fraunces for headings, Manrope for body
- Premium wellness app feel — clean, minimal, Gen Z friendly
- Mobile container: ~420px max-width, centered, with proper safe-area-inset-top padding. From 768px wide it sits in a frame beside a short pitch (see Big screens)
- Text contrast is WCAG AA everywhere (4.5:1, or 3:1 for large text). `muted-foreground` passes on every surface; don't go below `/85` of it for text

## Surfaces, type and motion

- Three surfaces, set in `src/index.css`: `bg-well shadow-well` (pressed in) < the page < `bg-card shadow-raised` (raised). Don't add borders or `shadow-sm`; the shadows carry their own hairline. Dividers use `hairline`. Primary buttons use `shadow-lift`.
- `heading` for Fraunces (tight tracking, light weight), `eyebrow` for small uppercase labels, `tabular-nums` on numbers that change or line up.
- `canvas` is the paper grain plus two soft washes. It's static images, not an SVG filter or a `blur()`, so it costs nothing to scroll. Keep the grain barely visible.
- `breeze` sways one plant layer. It and `breathe` pause while a sheet is open, because the blurred page behind it would be redrawn every frame.
- `halo breathe` is the warm light behind the plant. On Home its color follows the local hour (`HALO` in `src/lib/daylight.ts`, checked for contrast and for no blues in `tests/daylight.test.ts`). With reduced motion it only changes brightness.
- `arrive` pops items in once when a screen opens (Growth Log days, Greenhouse shelves). Give each a short `animationDelay`, and keep the last one under 0.3s.
- Animate `transform` strings, `opacity` and `filter` (not Motion's `x`/`scale` shorthands) for anything that loops, so the browser can run it off the main thread.

## Screens built so far

- **Onboarding (first run)** — "Preview a 21-day plant" on the welcome screen opens a read-only sample (`PeekSheet`), and the last step offers a daily calendar reminder. Between Welcome and Name, a skippable 5-card **walkthrough** (`Walkthrough`) shows how it works: days grow the plant, why one habit beats five, honesty grows roots, the AI remembers, and a plant in full bloom moves to the greenhouse. Going back from Name returns to its last card, or to Welcome if they skipped. 7-step flow shown when there's no saved profile: (1) Welcome, (2) Name, (3) Habit, (4) Why it matters, (5) When (Morning/Afternoon/Evening/Anytime chips), (6) Choose your plant (Succulent / Flower / Herb / Sapling, mature-form picker), (7) The planting moment (a seed drops into the same pot Home shows, then "It's planted, {name}." with the habit on its own line under "Your one habit", so any phrasing reads right). Progress dots count steps 2–6. On finish it saves a `UserProfile` to localStorage and springs into Home (continuous reveal — see below).
- **Home screen** — Welcome header, a kind notice after missed days, then the plant standing directly on the page (no card) with its habit, stage name, progress bar and what's left ("5 days until Budding", "Day 1 of your journey" for a new user, "Resting" while dormant). Below it, one surface holds the tagline, the 3 stats (Streak / Reflections / Longest) and the Growth Log link. Top right: Share (hidden on day one and while dormant), Greenhouse (always there) and Settings. A fully grown plant swaps the progress bar for "Move to your greenhouse". Check-in CTA persists "Checked in ✓" when today is already logged.
- **Daily Check-in** — Branches based on Yes/No answer, one question per screen, soft transitions
  - Yes flow: "How did it feel?" / "What helped you show up today?"
  - No flow: "What got in the way?" / "What would make tomorrow different?"
  - Yes confirmation: "Your plant has been watered. See you tomorrow."
  - No confirmation: "Honesty is its own kind of growth."
  - Reaching a new stage, or 7, 14 or 30 days of showing up, has its own title and a "Share this milestone" button that arrives once the plant has changed (`milestoneReached` in `src/lib/stages.ts`). It counts growth days, so a lost streak never takes one away. A No or a resting plant never gets one
  - After the last answer, waiting, reading the reply and the confirmation are one full-screen scene (`ReflectionRitual`), never a sheet or card: leaves from their own plant circle it in a 3D spiral while the AI thinks, then wind into it as it rises to make room, and the reply comes into focus word by word. On the confirmation, a **Yes** waters the plant (drops, ripples, then it springs up) and a **No** sends amber light down the roots as they grow. Nothing changes until the water or light arrives (`changed`)
  - Yes increments streak. No does NOT increment streak. Both count toward Reflections counter if user wrote a response. Every check-in is saved to the profile's `checkIns[]` in localStorage.
- **Growth Log** — Monthly calendar view (driven by the profile's real `checkIns`) with green dots for Yes days, soft red for No days, neutral for empty. Today has a subtle ring. Tapping a checked-in day opens a sheet with both reflections and the AI's reply if there was one. Legend: filled green = "Showed up", outlined red = "Reflected" (the shape differs so it doesn't rely on color). Below the calendar: **Patterns** and the original why.
- **Patterns** — unlocks at 5 check-ins: consistency, strongest day, usual time of day, root vitality. From journey day 14, once the plant is past the seed stage, **Then vs. Now** (`ThenAndNow`) shows the seed beside the plant it became, over the original why (which then isn't shown a second time below). Sentences, not charts. If the check-ins don't clearly show something, leave it out or say so; never guess.
- **Greenhouse** — finished plants on shelves. Tapping one shows its numbers and why, and "Look back" opens its own Growth Log. Before the first one moves in, `EmptyShelf` shows a sunlit shelf with the faint shape of the plant they're growing.
- **Harvest** — for a flowering plant that's awake. Pick a new habit or the same one again. **Nothing moves until the new seed is planted** (`harvestAndReplant`), so nobody is ever without a plant, and every check-in goes with the old one.
- **Share your plant** — a 9:16 story card (1080×1920 PNG). The preview is the exact image that gets shared. Opened from Day 7, 14 or 30, it shows days shown up instead of the streak. The habit can be left off, and is never offered if it matches the crisis check.
- **Settings** — one sheet: edit name, habit, why and when (the plant never changes), daily reminder, sound, backup, privacy.

## The plant system

**`growthOn(checkIns, today)` in `src/lib/growth.ts` is the only source of truth.** Streak, longest, reflections, stage, grace and dormancy are all worked out from `checkIns` each time; none of them is stored. Change the rules there and in `tests/growth.test.ts`.

STAGE comes from **growth days** (every day they've shown up, which never goes down), not from the current streak:

- Seed: Days 0-3
- Sprout: Days 4-7
- Sapling: Days 8-14
- Budding: Days 15-30
- Flowering: Day 31+

Missed days (decided by the founder, don't soften or harden):

- 1 missed day is a grace day: the streak holds if they check in the next day.
- "No" check-ins hold the streak. They never add to it.
- 2+ missed days: streak goes to 0 and the plant goes **dormant** (droopy, muted colors, a few fallen leaves). It keeps its stage and roots, and never goes back to a seed.
- Showing up 2 days in a row wakes it. There's no grace day while dormant; a No in between is fine.

Reflections are the second axis, on the same plant: leaf greens deepen up to 15 reflections, and the roots in the pot's cutaway front get longer with **every** reflection up to 15 (`rootLengths` in `growth.ts`). `ROOT_LEVELS` (1 / 3 / 7 / 15) only names them in Patterns. Home explains it in one line: "Showing up grows it. Reflecting roots it."

The user picks a **species** at onboarding (`succulent` / `flower` / `herb` / `sapling`), stored in the profile. The Home plant card renders that species at its current stage via `PlantVisual` → `PlantArt`. **All 5 stages of all 4 species now have premium, hand-built SVG art** (gradients, soft drop shadows, warm sun glow, grounding shadow, gradient pot). Each species keeps its identity at every stage (e.g. succulent = low rosette, sapling = woody tree with a canopy).

- **Seed stage is shared across all species** — a plump teardrop seed nestled in the soil, just splitting at the tip. No green. The chosen species only appears from Sprout stage onward (this makes Day 4 an earned moment).
- Stage changes animate part-by-part with springs: the soil breaks, the stem/trunk rises as the old plant sinks, leaves unfold from the bottom up, then bud/flower/accent and one `SunBloom`. The sun glow pulses +25% once on any stage change (and once on the onboarding reveal).
- `prefers-reduced-motion` skips all springs/pulses and renders final states.

## AI layer (built)

- After both answers, `/api/reflect` (Vercel function) asks Claude for a short reply in a close friend's voice, using the profile and the last 10 check-ins. The key is read only from `ANTHROPIC_API_KEY` on the server.
- Model: `claude-sonnet-5-6` at `low` effort. Set `REFLECT_MODEL` in Vercel to try another (e.g. `claude-haiku-5-5`). Thinking can't be turned off on Sonnet 5.6 and counts toward `max_tokens`, so don't lower that to shorten replies; change the prompt.
- The system prompt is fixed text. Everything the user typed goes in the user message as JSON, never in the system prompt.
- **Time capsule:** on the first AI reply on or after journey day 14, 30 and 60, the AI brings back the original why. Worked out from `checkIns` (`milestoneFor` in `src/lib/reflect.ts`), so nothing extra is stored.
- The check-in is saved **before** the AI is called; `onReply` adds the reply later.
- Answers need 15 characters (`isEnough`). Crisis language skips that minimum.
- **Endpoint protection:** cross-site requests are refused, text is cut to the app's own limits, calls time out after 8s, and `api/_rateLimit.ts` allows 20 calls per 10 minutes and 150 per day per IP. Counts are per serverless instance unless `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set.
- Vercel runs `api/` as native ES modules: **runtime** imports there need a `.js` extension (type-only imports don't).
- `/api` doesn't run in Vite dev, so locally every reply is a fallback line. Test the real voice on a Vercel preview.

## Safety and trust rules (don't weaken these)

- **Crisis check runs on the device first.** `detectCrisis()` in `src/lib/safety.ts` runs before any network call or loader. A match saves the check-in, sends nothing, and opens `SupportScreen` (988, helpline link). No plant, streak or celebration copy may appear on or after it.
- **The server can also ask for support.** The prompt's SAFETY section outranks Rocky mode. The model starts such replies with `[[support]]`; the API strips it and returns `needsSupport: true`.
- Matched text is never sent later either: `buildReflectRequest` drops those check-ins from history and blanks a matching habit/why.
- Rocky mode is only for quitting the habit, never for hopelessness about life or self.
- `FALLBACK_RESPONSES` must stay kind and true whatever the user wrote: nobody has read it at that point.
- Real AI replies carry a small "AI" label; fallback lines don't. The AI admits being an AI if sincerely asked.
- `PrivacySheet` copy is a set of promises. If what we send, or Anthropic's retention, changes, update the copy in the same commit.

## What's coming next

- AI scores reflection quality (depth, not feelings) — higher quality reflections give more vitality

## What's coming after that (Phase 3+)

- User **accounts + cloud** storage — currently persisted to `localStorage` (single browser, single user; survives refresh but not device changes / clearing storage). Real accounts + sync still to do. Until then, Privacy & Data has backup and restore.
- Push notifications (daily reminders are calendar events for now)
- Monetization (TBD — likely tied to AI insight depth, premium reflection features, plant cosmetics)
- Extend premium per-stage art beyond the 4 species if more living things are added

## Tech stack

- React + Vite + TypeScript
- shadcn/ui
- Tailwind CSS
- Deployed on Vercel (auto-deploys from main branch on GitHub)
- GitHub repo: abhinavyeruva-coder/Nurture-App
- Live URL: https://nurture-app-eight.vercel.app

## User testing feedback (collected 6/25/2026)

- 5 testers; all understood the concept instantly without explanation (positive — visual design carries the meaning)
- Tester quote: "There has to be a number telling me how far along I am to growing my plant" — led to growth stages feature
- Some testers framed it as a procrastination app, not reflection — note that the reflection identity may need to be more visually prominent later

## Founder notes

- Founder is Abhi, a 10th-grade student building this with Claude Code
- Communication style: direct, casual, peer-to-peer
- Founder is design-conscious and pushes back on bad logic — engage with reasoning, not just compliance
- Build philosophy: ship the visible layer first, test with real users, then layer in invisible/AI features

## Code map (where things live)

- `src/App.tsx` — **profile-driven** top-level router. Loads the `UserProfile` from localStorage on first render; if none → renders `OnboardingFlow`, else routes `home` / `checkin` / `log`. Holds the `intro` flag for the one-time onboarding→Home reveal. `handleCompleteCheckIn` saves one record per day to `checkIns[]`; everything else comes from `growthOn()`. A check-in belongs to the day it was opened, even if it runs past midnight. All screens crossfade in one `AnimatePresence` so onboarding → Home is continuous.
- `src/lib/profile.ts` — `UserProfile` type + `PlantType`, and `loadProfile` / `saveProfile` / `createProfile`. localStorage key is **`nurture_user`** (JSON). `loadProfile` validates shape and returns null on missing/corrupt.
- `src/lib/safety.ts` — `detectCrisis()`, the on-device crisis phrase list. No regex lookbehind (breaks older iOS Safari).
- `src/components/SupportScreen.tsx` — crisis support screen, used by check-in and onboarding.
- `src/components/BottomSheet.tsx` — the one bottom sheet (Radix Dialog + Motion). Swipe down, tap outside, Escape or the button closes it. The page brightens as it's pulled, and a flick carries its speed out; it has to finish quickly, because nothing behind it can be tapped until it's gone. If the content scrolls, only the top of the sheet drags.
- `src/components/AiLabel.tsx` — the "AI" tag for words the AI really wrote.
- `src/components/PrivacySheet.tsx` — Privacy & Data copy in a `BottomSheet`. Shown in Settings (`PrivacyCopy`), and opened from onboarding's welcome screen and the "why" step. Shows `BackupPanel` on top when given `backup` (not on the "why" step).
- `src/components/BackupPanel.tsx` + `src/lib/backup.ts` — save (share sheet on phones, download elsewhere), copy, and restore by file or paste. `readBackup` is all-or-nothing, and nothing is replaced until the user confirms. **If `UserProfile` or `CheckInRecord` changes, update `readBackup` and `tests/backup.test.ts`**, or the new field is dropped on restore.
- `src/components/InstallTip.tsx` + `src/lib/install.ts` — dismissible "Add to Home Screen first" tip on the welcome screen, iPhone Safari only. Don't show it to people who already have a plant: the installed app would start empty.
- `src/components/ReflectionRitual.tsx` — the scene after the last answer, with phases `absorb` → `reply` → `done`. The plant is always laid out at 256px there and scaled, so anything placed around it in px shrinks with it. `MIN_ABSORB_MS` (1.4s, in `CheckInScreen`) is the shortest wait; support skips it.
- `src/components/LeafSpiral.tsx` — the leaves circling the plant while the AI thinks, in CSS 3D. No `opacity`, `filter` or `overflow` between the leaves and the `space-3d` box, or the 3D goes flat. At the seed stage the leaves are the same for every species, so Day 4 stays a surprise.
- `src/lib/sound.ts` — plays everything: `playSound(name)`, `startMusic` / `stopMusic`, the one on/off switch (`useSoundOn`, saved per device under `nurture_sound`, not in the profile or backups) and `buzz` for light taps on Android. Nothing in it may throw. It fades to silence when muted, when the app is hidden and on support, and only ever changes a level with `setTargetAtTime`, which can't click.
- `src/lib/thinking.ts` — the breeze and shimmer while the AI thinks (`startThinking` / `stopThinking`). Works for any wait. It settles into the `reveal` chord as the reply opens. Support never gets either: `silence()` fades everything and drops any sound already asked for.
- `src/lib/soundbook.ts` — every effect as a few notes. **To swap in a studio recording, add the file to `public/sounds/` and a line to `RECORDINGS`.** Everything is in C major so it fits over the music. A Yes gets three rising notes; a No gets two low notes that rise and come home, never anything that sounds like a mistake; a new stage gets the big arpeggio. Keep taps quieter than those. Sounds heard often go through `nextTake`, so no two in a row match: the wooden knock moves 3–5%, but notes move an eighth of that, because 5% is nearly a semitone and would sound out of tune. `plant` gives each species its own voice, richer as the roots deepen; a seed sounds the same for every species, so Day 4 stays a surprise.
- `src/lib/instruments.ts` — marimba, kalimba, electric piano, cello, water and so on, plus the room reverb and the limiter. Phone speakers play almost nothing below about 300 Hz, so low notes need overtones.
- `src/lib/music.ts` — the onboarding music, made up bar by bar. Starts on "Get started" and fades out over the start of Home. First-run onboarding only. It drops to `TYPING_LEVEL` while a text box has focus, and `WARMTH` makes it airier in the morning and cozier at night.
- `src/lib/taps.ts` — one listener that puts a warm tap under every button and wakes the audio inside the tap, which iPhones need. New buttons get this for free. `data-step` moves its note up the scale, so onboarding climbs and a check-in goes C, E, G (a No starts on the same note as a Yes). `data-tap="back"` is for going back or dismissing (`BottomSheet` plays it itself, however it's closed), `"flick"` for chips and arrows (switches get it on their own), `"open"` for the Growth Log and greenhouse. `data-tap="none"` is for anything that makes its own sound, and for `SupportScreen`, which must stay silent. Scripted `.click()` calls don't count as taps, so test sound with real input.
- `src/components/Walkthrough.tsx` — the intro cards, on native scroll snapping. The scroller runs up behind the header so a plant's glow isn't cut off. The sample reply says "Example", never the AI label.
- `src/components/FocusWords.tsx` / `StepDots.tsx` / `Toggle.tsx` / `GreenhouseIcon.tsx` — words coming into focus, progress dots, the on/off switch, and the glasshouse icon.
- `src/components/Watering.tsx` — the drops, ripples and soil glow after a Yes. Never blue.
- `src/components/Glide.tsx` — the highlight that glides to whichever choice is picked. A few leaves ride its trailing edge; they're its children, so they can't drift from it. `WhenPicker.tsx` (onboarding and Settings) and the plant picker use it. Its comment lists the classes the group needs.
- `src/components/StageProgress.tsx` — Home's progress bar with a sprout on its tip. It remembers what it showed last, so coming back from a check-in moves it on by that day.
- `src/components/TinyLeaf.tsx` — a small leaf with its own colors, for places with no plant on screen.
- `src/components/OneRoot.tsx` — the drawing on the "Why one habit works" card. **Never claim that 31 days (or any number) is proven to form a habit**; the card says why one habit and honest reflection help it stick.
- `src/components/SoundButton.tsx` — the speaker in the corner of onboarding.
- `src/components/SunlitShelf.tsx` — the greenhouse window and shelf, used by `EmptyShelf` and the walkthrough's last card.
- `src/components/TiltCard.tsx` — tilts the story card preview toward your finger. Only the preview moves; the shared image is untouched.
- `src/lib/motion.ts` — shared easing, `screenMotion` (screens rise) and `stepMotion` (steps glide, reversed when going back).
- `src/lib/reflect.ts` — builds the AI request, calls `/api/reflect`, returns a `ReflectResult` (`text`, `needsSupport`, `source`). Shared with `api/reflect.ts`, so it must use relative imports.
- `tests/` — `npm test` (Node's built-in runner; Anthropic is mocked). Add a case to `safety.test.ts` whenever the phrase list changes.
- `src/components/OnboardingFlow.tsx` — the 7-step flow (slide/spring transitions, progress dots for steps 2–6, per-step validation). Contains `PlantingMoment` (Screen 7): the seed falls, throws up some soil, hops and settles in, one `SunBloom`, then the personalized message + "Start growing".
- `src/components/AppFrame.tsx` — the single mobile shell (≤420px, centered) and the paper `canvas` behind everything. Does NOT handle safe-area padding (see gotcha below).
- `src/components/HomeScreen.tsx` — header, missed-day notice, the plant with its stage and progress, one surface with the stats and log link, check-in CTA. Takes one `growth` object. The `reveal()` helper drives the spring-staggered onboarding entrance.
- `src/components/PlantVisual.tsx` — the user's plant on Home and in check-in. Takes `type` + `growth`, swaps only the plant when the stage or dormancy changes, pulses the glow, and describes the picture for screen readers. `glowRoots` lights the roots up and `perk` makes the plant spring up.
- `src/components/LivingPlant.tsx` — the plant moving in the wind, and the rustle and pollen when it's tapped on Home (`PlantVisual alive`). **It's drawn as a few stacked SVGs, one per `PlantLayer`, and only whole layers move.** Swaying leaves inside one SVG kept a slowed-down CPU 86% busy; layers cost about 2%. A new plant part has to say which layer it's in (`Stem`, `Leaf` and `Pop` already do, otherwise wrap it in `On`), or it gets drawn once per layer. The story card and the picker still use the single drawing.
- `src/components/PlantArt.tsx` — **the premium illustration system.** Shared `PlantDefs` (gradients + soft-shadow filters; takes `reflections` and `dormant` to set the colors), `PremiumPot` (thrown terracotta, lit from the upper left, with a `WINDOW` cut into the front that follows the rim, sides and foot; the roots have to fit inside it), `GroundShadow`, `PLANT_GLOW`. Shared `SeedStage`; its shadow goes behind the seed, never over it. `Collar` heaps soil around the foot of a stem. Per-species stage bodies (`FlowerStage` / `SucculentStage` / `HerbStage` / `TreeStage`) built from shared `Stem`/`Leaf`/`Pop` spring helpers. `PlantStageBody` routes type+stage+dormant; droop is handled by `Leaf`, `Canopy` and `HangingFlower` through the `Dormant` context. `PlantArt` is the picker cell (fully grown, full roots). Shared viewBox `0 0 64 66`, oklch palette.
- `src/components/CheckInScreen.tsx` — the Yes/No branching check-in. `YES_COPY` / `NO_COPY` hold the per-branch copy. Remembers the plant as it was `before`, to tell whether the check-in woke it.
- `src/components/GrowthLogScreen.tsx` — monthly calendar + day-detail view; reads the profile's real `checkIns`.
- `src/lib/growth.ts` — the growth rules (see The plant system). `src/lib/useToday.ts` keeps "today" current when the app stays open overnight.
- `src/lib/checkins.ts` — `CheckInRecord` type and date helpers (`toDateKey` / `fromDateKey` / `daysBetween`). There is no `TODAY` constant; use `useToday()`. `MOCK_CHECKINS` is sample data for demos and isn't wired in.

- `src/lib/patterns.ts` + `src/components/PatternsSection.tsx` — the insights and their wording. `canLookBack` decides when Then vs. Now shows. Rules are in `tests/patterns.test.ts`.
- `src/lib/greenhouse.ts` — `canHarvest` and `harvestAndReplant`. `UserProfile.greenhouse` holds `HarvestedPlant[]`; `loadProfile` and `readBackup` treat a missing one as empty.
- `src/lib/storyCard.ts` + `src/components/ShareSheet.tsx` / `ShareButton.tsx` — draws the card from the live plant SVG on a canvas. `src/lib/files.ts` shares or downloads any file. The card uses hex copies of the palette, like `public/og-image.png`.
- `src/components/SettingsSheet.tsx` — the Settings pages. New habit or why text goes through `detectCrisis()` on save.
- `src/lib/reminder.ts` + `src/lib/saveReminder.ts` — the `.ics` reminder. It has no time zone, so 8 PM stays 8 PM. The habit is left out on purpose: calendars sync and get shared.
- `src/lib/frame.ts` + `src/components/Showcase.tsx` — the big-screen frame and pitch. `src/assets/qr.svg` is a fixed picture of the live URL; make a new one if the URL changes.
- `src/lib/offline.ts` — registers the service worker and loads the on-demand screens early.

## Big screens

- `desk:` in `index.css` and `useDesk()` in `lib/frame.ts` hold the same rule: at least 768px wide and 600px tall (so a phone held sideways stays full screen). Change both together.
- Inside the frame, `--app-height` is the frame's height and the frame scrolls, not the page. Size things with `calc(var(--app-height,100dvh)*0.3)`, never plain `dvh`.
- `BottomSheet` opens inside the frame there, and on the page itself on phones.
- Phones never download the pitch.

## Implementation notes & gotchas (read before touching layout)

- **Safe-area padding lives at SCREEN level, never as a stacked wrapper.** Each screen root uses `pt-[max(env(safe-area-inset-top),28px)]` ON its own `min-h-app` box (border-box, so the inset is absorbed inside the screen height). Do NOT add a separate padded wrapper around a `min-h-app` element — that stacks `inset + 100% > 100%`, which caused a desktop scrollbar and knocked the frame off-center. This bug was diagnosed and fixed; don't reintroduce it.
- **Use `min-h-app`, not `min-h-screen`.** It's the visible height (`100dvh`), and shrinks to what's above the keyboard while typing (`useKeyboard.ts`). Use the `keyboard:` variant to tighten spacing then.
- **The main action goes at the bottom**: `<Button size="cta">` after a `flex-1` area holding everything else. Tap targets are at least 44×44px. Anything pressable that isn't a `Button` gets the `press` class.
- Home's check-in button is `sticky` so it stays in reach on short screens. That needs `overflow-clip` (not `overflow-hidden`) on `AppFrame`.
- Text can't be selected by default. Put `select-text` on anything the user or the AI wrote, and on helpline text.
- `index.html` viewport meta must keep `viewport-fit=cover` or iOS reports `env(safe-area-inset-top)` as 0.
- The 5th growth stage is named `flowering` in code (not "flourishing").
- Reflections counter increments on ANY check-in with written text (Yes or No); only Yes increments the streak.
- **State persists in `localStorage` under `nurture_user`** (single browser/user). Survives refresh; clearing storage resets to onboarding. Real accounts/cloud sync is still Phase 3.
- **Premium plant art (`PlantArt.tsx`) — all species share the same pot, soil, sun glow, grounding shadow, and shadow filters.** Only the plant on top differs. Never give one species a different pot. Seed stage is shared and identical across species. Add new stage art via the `Stem`/`Leaf`/`Pop` helpers so entrances stay consistent (`RISE` for stems, `UNFURL` for leaves, `SPRING` for the rest, staggered stem → leaves → accent).
- SVG filter `flood-color` uses hex (feDropShadow); gradient stops use oklch. To grow an SVG part from its base use `style={FROM_BASE}` (`originX`/`originY`). Motion ignores `transformOrigin` on SVG parts and scales from the center.
- Onboarding → Home is ONE continuous moment: the planting seed and the Home seed match, the reveal springs the card in with a slight overshoot, staggers the rest, and pulses the glow once. All motion is gated behind `prefers-reduced-motion`.
- Plant gradients have global ids. Two plants on screen at once must have the same leaf color, or the second takes the first's; `PlantVisual vivid` is for that.
- `heading` uses `text-wrap-style`, because the `text-wrap` shorthand undoes `truncate`.
- `vite.config.ts` preloads the two first-screen fonts and fails the build if it can't find them.
- `motion/react` is the import (not `framer-motion`). Roots "grow" via SVG `pathLength`.

## Install (PWA)

- `public/manifest.json`, the `apple-mobile-web-app-*` tags in `index.html` and `public/icons/` make it installable.
- **An installed iPhone app doesn't share `localStorage` with Safari.** Someone who starts in Safari and installs later gets a fresh onboarding in the installed app.
- Safari can clear a site's storage after 7 days of Safari use without opening it. `App.tsx` calls `navigator.storage.persist()` to ask the browser to keep it.
- **Offline:** `vite-plugin-pwa` writes `sw.js` at build time and saves the whole app. A new version downloads quietly and is used the next time the app opens, so nothing reloads mid check-in. `/api` is never cached.
- An offline check-in saves as usual and shows `OFFLINE_RESPONSE` right away, with no AI label.
- To test it, use `npm run build && npm run preview`; there's no service worker in dev.
- Icon and theme colors are hex copies of `--background` and `--primary`. Update them if the palette changes.

## Build / deploy

- `npm run build` runs `tsc -b && vite build` — a TS error fails the Vercel build. Type-check locally before pushing.
- Pushing to `main` auto-deploys via Vercel. `.claude/settings.local.json` is local-only — keep it out of commits.
