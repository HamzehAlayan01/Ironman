# Hamzeh's second brain (site title: htc) — and 42k, its first room — context for AI assistants

The site is an umbrella: a **home** at `/` (`src/app/page.tsx`) with a **room** (portal) per part of his life, each with
its own look. **42k** — the cut + lifting + marathon tracker — is the first room, at `/42k` (`src/app/42k/*`). **money**,
**read**, **cello**, **2027** and **life** are live rooms too (see their sections below). Call it **42k**, never "Road to 42K" (his ask, 2 Dec). Built with Claude from 1 Dec 2026; this file carries the
context. Read it (and SECOND-BRAIN.md before adding a room) before changing anything.

**Private (15 Dec):** everything is behind login except exactly `/login` and `/robots.txt` (+ `/api/calendar/*`, own
192-bit key). Exact-path matching in middleware. Signed-out visitors are redirected to `/login` (plain email +
password, sign-in only; sign-ups off in Supabase). Domain: htc-h.vercel.app. Security headers in `next.config.ts` (no framing, nosniff, no-referrer,
HSTS, noindex) + robots disallow all. Every server action checks the session; data is RLS "own rows".

Shared across rooms: login (`/login`, middleware), Supabase project, `/api/*`, root layout (fonts, PWA). Old 42k URLs
(`/progress`, `/train`, …) redirect to `/42k/…` (`next.config.ts`). The installed PWA starts at **home `/`** (since 30 Dec;
manifest shortcuts: 42k, log pages, spend, moment, highlight, saturday). **Room switcher** (`RoomSwitch.tsx`, 30 Dec):
"⇄ rooms" next to "← all rooms" in every room's layout (and a grid icon on 42k's phone bar) opens a bottom sheet of all
rooms; Saturday glows on Saturdays. **Home** (`src/app/page.tsx`, redone 31 Dec at his ask): full width (`k-pad`), a
"saturday." banner Sat–Mon, then a bento of room cards (12 columns on desktop: 42k 8 + 2027 4 / read 5 + cello 7 / life 7
+ money 5; phones: 42k and 2027 full width, the rest two by two). Every card = name + one-line brief, a "today" line,
and four stats along its foot split by hairlines (two on phones, with short labels) — and its room's own motion (`.h-*`
at the bottom of `globals.css`): 42k a perspective road with running lane dashes, pulsing lamps and the jump-roping
runner; 2027 twinkling stars, turning rings, a shooting star; read spines breathing on a shelf; cello a moving candle and
a staff that draws itself; life a flickering lamp and a blinking caret on today's sheet; money falling leaves. Cards rise
in one after another; everything stops under reduced motion. The old "today" text box is gone (its lines live on the
cards). **To-do lists on home (31 Dec, his ask — "the weekly one is the most important"):** right under the header,
"this week." (Sat → Fri, 7 of 12 columns, two columns of room groups) beside "today." (5 of 12). Both are **pulled from
the rooms' goals** (`src/lib/todoData.ts`: `weekAuto` — 42k runs / long run / lifts / steps days / supplements days /
green days (6) / meal prep / check-in, read pages + audiobook minutes at this week's pace / podcasts, cello lectures (3)
/ study days (5), life moments (7), money casual limit / payday transfer, 2027 Saturday review / milestones due this week
or overdue, "the line." clean days (group labelled "private"); `dayAuto` — today's lift / run / rest, steps, protein,
eat to plan, supplements, ACV, window, Saturday meal prep, each reading book's and the podcast's share, cello cards,
today's moment, 2027 milestones due today) and **not locked** (`src/lib/todos.ts`, tested in `tests/todos.test.ts`):
items tick themselves from the numbers and **sync both ways with their rooms** (1 Jan 2027, his ask: "if I cross ACV
on home it's crossed in 42k, and the other way, for all"): an auto item has no home-only tick any more — its state is
always the room's, and ticking it on home writes to the room (`Act` in todos.ts → `perform` in `HomeTodos`: 42k log
booleans ACV / window / supplements (all four) / lift or walk + mobility / meal prep via `saveDay`; steps, protein and
run km ask for the number inline and save it to the day log; the sit → `setSit` 30/0; today's Bach bar → `learnBar`;
2027 milestones → `toggleMilestone`; a book's share → `logReading` / untick = `undoToday` (today's sessions removed, page
back); a podcast's minutes → `logEpisode`, one way). Items that count or need the room (weekly counts, eat to plan,
cello cards, today's moment, check-in, payday, the review, pick a podcast) have a dashed box that opens the room. His
own items keep their ticks in `todo_ticks`. He can rename or change a target (from now on; "original
name" undoes), take off this day/week or for good ("n taken off · show" → put back), and add his own (just this one or
every day/week). Tables `todos` (key = auto item, `own:<id>` overrides; period null = always) + `todo_ticks`; writes
`src/app/todoActions.ts`; UI `components/HomeTodos.tsx` (`.td-*` in globals.css). Money's limit is never ticked
automatically before its week ends. Never touches any room's data or 42k's score.
New rooms: their own route + layout + look, their own tables, and they never affect
42k's green day or streak.

## The athlete and the plan (source of truth for `src/lib/plan.ts`)

- 25, 187 cm. Start 1 Dec 2026: 95.5 kg, ~24% body fat. Goal: **85 kg by the marathon on Fri 2 Apr 2027**;
  ~10% body fat is the summer goal, after the race. Did keto before (140 → 95 kg).
- Half marathon run solo in Amman (King Hussein Park) on Fri 4 Dec 2026.
- **Diet:** keto Sun 6 Dec → Fri 26 Feb, kept through Ramadan: **< 50 g net carbs the first week (6–12 Dec, his ask on
  6 Dec — still learning what carbs are in food), then ≤ 30 g, and ≤ 50 g from Wed 23 Dec** (his ask: 30 was too low to
  live with; `KEY.carbs50`, same kcal, 9 g less fat; 13–22 Dec stay 30 so history isn't re-scored; `KEY.ketoEase`,
  `plan.carbCap`). **Long-run Fridays on keto get ≤ 80 g from Fri 1 Jan** (his ask 30 Dec — targeted keto:
  a banana or 2 dates 15–30 min before, a gel or 2 dates at halfway on runs > 90 min, which also trains the gut for race
  gels; Ramadan Fridays: dates at iftar; `KEY.fridayFuel`, `fuelDay`, same kcal with less fat; the run text carries
  "· fuel: …", which the calendar puts in the event description, not the title). Carbs come back Sat 27 Feb,
  carb load Wed 31 Mar – Thu 1 Apr. 16:8 eating window outside Ramadan. Macros per day type in `MACROS`.
- **Ramadan ≈ 8 Feb – 8 Mar 2027** (moon sighting may shift a day; Eid ≈ 9 Mar). He fasts; 2 meals + a shake.
  Lifting moves to after iftar on Sat/Mon/Wed/Thu (Sun/Tue clash with his second job). Long runs after iftar, cap 26 km.
- **Lifting from Sat 2 Jan 2027 (his new set-up, `SPLIT_JAN_FROM`): Upper A Sat (+ meal prep) · Arms Sun (45 min,
  4:15–5:00, before the lecture) · Legs + farmer walks Tue (4:15–5:30, before the lecture) · Upper B Wed (after the run
  home) · Thu rest · Fri = the long run only.** Runs unchanged. Applies until Ramadan; Ramadan, post-Ramadan and the
  taper keep the plans below. 19 Dec – 1 Jan keep the split below so history isn't re-scored.
- **Lifting (from Sat 19 Dec, his call on 16 Dec — chest and back twice a week):** 4 days — **Upper A** (chest + back)
  Sat + meal prep, **Legs** (+ farmer walks) Sun 4:15–5:30 before the lecture, **Upper B** (shoulders + back) Wed after
  the run home, **Arms** Fri after the long run (45 min, the scheduler puts it at 13:00+). Mon = short run only, Tue =
  lecture night, Thu = rest. The two upper days sit 3–4 days apart on purpose. Days before 19 Dec keep the old
  Legs/Push/Pull/Arms split (`UPPER_SPLIT_FROM` in plan.ts) so history isn't re-scored. Ramadan: Upper A Sat / Legs Mon
  / Upper B Wed / Arms Thu (optional), all after iftar. After Ramadan, 3 days: Upper A Sat / Legs light Sun / Upper B +
  Arms Wed. Peak/taper: legs very light Sun 14 Mar, last legs Sun 21 Mar, race week Upper A light Sat 27 + last lift
  Upper B + Arms Tue 30 Mar; no legs in race week. Calendar "Gym Push/Pull" blocks count as upper (no script re-paste).
  Jeff Nippard Min-Max based, logged in MacroFactor.
- **Running:** 3 runs/week — Mon short 3–4 km, Wed run home from the office (5 → 10 km, race-pace work from Feb),
  Fri long run (must). Peak 30–32 km on Fri 12 Mar, taper from 20 Mar. Cutback weeks W5, W9, W12.
- **Weeks run Sat → Fri.** W0 = 1–4 Dec (half week), W1 starts Sat 5 Dec, W17 ends on race day.
- Saturday meal prep is a must. Thursday is rest (walk + mobility) — including Thu 10 Dec (he removed the moved legs day).
- Key lifts tracked on Train: Incline DB press (kg per hand, replaced bench), hack squat/squat, row, DB shoulder press (kg per hand, replaced OHP on 23 Dec — old OHP sets stay in the log but get no card, so barbell and dumbbell PRs never mix), pull-ups, EZ curl.
- Schedule: flexible 9-hour job (start 7–11, leave 4–8, 30–60 min commute); second job Sun + Tue 6:30–9:30 PM; Fri/Sat off.
- **Habits (7, his call on 1 Dec):** diet on target (kcal + keto carbs), protein, training as planned (lift and/or run;
  rest day = walk + mobility tick), 6.5k steps, window/fast, supplements (one habit, ticked as creatine 5 g, magnesium,
  omega-3, zinc), ACV. **Green day = 5 of 7 and diet must be one of them.** No sleep, no electrolytes tracking.
- **To-dos (not scored, bonus XP):** meal prep (Saturday, nags until done that week), log top sets on lift days,
  check-ins every second Saturday (`CHECKIN_DATES`).
- Uses Android (PWA install via Chrome). Lives in Amman → all "today" logic uses `Asia/Amman`.

The same plan also lives in a Claude Sheet ("Road to 42K Tracker") — he doesn't use it (23 Dec); the app is the tracker. `tests/plan.test.ts` checks the weekly km against it
(W0…W17 = 25.1, 18, 22, 25, 27, 23, 31, 34, 36, 28, 30, 35, 27, 37, 43, 38, 28, 51.2). Change both or neither.

## Game design decisions (keep these unless he asks)

- Points reward **controllable behaviour** (habits, workouts, logging), never the scale — weight swings with keto,
  Ramadan and carbs coming back. Weight only appears as a reward *milestone*.
- Green day = 5/7 with diet. "Never miss twice": one non-green day per Sat→Fri week is covered by a freeze; a second in a
  row breaks the streak and costs the jar.
- Punishment is **money in a jar** given away (missed long run, no meal prep, double miss) — never extra cardio or
  skipped meals.
- Rewards need XP **and** a milestone: running shoes (2.5k, ≤ 90 kg) → GPS running watch (5k, 30 km run) → **road bike**
  (9k, marathon + 85 kg — id `bike`, his swap on 31 Dec: the next chapter's tool) → **Hamilton Jazzmaster Open Heart (no
  XP: 100 clean days in a row on "the line.")** → new cello (13k, ≤ 10% body fat). He already owns a Tissot PRX.
- **"the line."** (31 Dec, his ask — a private 2027 goal; keep the wording on screen discreet): only slips are stored
  (`settings.slips date[]`; `setSlip` can mark/undo today or yesterday, two taps); every other day from 1 Jan 2027 up to
  yesterday counts as clean (`src/lib/line.ts`, tested in `tests/line.test.ts`). Shown on Today after the log (`LineCard`):
  in a row / 100, clean days this year, longest — two numbers that never reset, and a slip restarts only the run toward
  the Jazzmaster (`RewardView.meter`). After a slip, the slip protocol in one line; no red. No meditation rewards (his
  call). Never touches the green day, streak or XP.
- **"the sit."** (31 Dec, his ask — meditation, 30 min a day with Waking Up, from 1 Jan 2027): minutes per day in
  `settings.sits` (jsonb `{date: minutes}`; `setSit` for today or yesterday, 0 takes it back). Rules in `src/lib/sit.ts`
  (tested in `tests/sit.test.ts`): ≥ 30 min = a full sit; ≥ 10 min = the week's one **storm day** (Sat → Fri, the plan
  doc's floor); a second short day that week is logged, not counted. Stats: this week (Sat → Fri dots: full / half =
  storm / faint = short), in a row (through today once done, else through yesterday), longest, days this year,
  minutes. `SitCard` sits right above `LineCard` on Today ("done · 30 min", "10 min · storm day", any minutes, "I sat
  yesterday", take it back). Feeds the home lists (group "mind": daily 0/30 min, weekly n/7 days) and the 2027 goal
  (source `42k.sit` = days sat / 365; a goal with "meditat" in its title and no source reads it automatically). No
  rewards (his call), no red, never touches the green day, streak or XP.
- Everything in `game.ts` is derived from logs at request time (nothing stored), so rule changes re-score history.
- Colours: score 9 teal, 7–8 green, 5–6 amber, ≤4 red, unlogged grey (`src/lib/colors.ts`). He asked for colour coding
  explicitly.
- **Look ("dark fog", Pinterest-style):** near-black/fog-grey palette (`@theme` in `globals.css`), heavy lowercase
  headings with a full stop ("today."), Inter Tight + Courier Prime (typewriter) via fontsource, film grain + vignette.
  Noto Kufi Arabic for Arabic quotes (`font-arabic`). Real people's photos are never used. He tried the indigo palette on
  every card (2 Dec) and went back to this — keep it.
- **The quote card is the one exception ("90s night", his pick on 2 Dec, from an anime still he liked — palette only,
  no scenes):** indigo #04050b · #090c22 · #16205a · #3346a0 · #9aa6d8 · #eceef8 (`.night-quote`), animated by
  `QuoteSkyGL.tsx`, a slow three.js domain-warped "silk" shader (no objects — "just the colours"), half resolution,
  ~30 fps, paused off-screen; runs on the sidebar quote on desktop and the Today quote on phones (`live` prop), still
  frame under reduced motion or Background "still"/"off". Collected/dropped quote cards stay paper. The options he was
  shown live in the "Quote card options" artifact.
- **3D background:** `FogRoad.tsx` (plain three.js, loaded client-only through `Backdrop.tsx`): a night road with street
  lamps drifting past. Fog density follows today's score (`clarity` = score/9) — the fog lifts as he shows up.
  Respects prefers-reduced-motion, pauses on hidden tabs, and More → Background toggles moving/still/off (localStorage).
- **Quotes** (`src/lib/quotes.ts`): short, dry, no exclamation marks, no clichés or misattributions. One per day by date
  (shuffle-bag: a whole pool shows before any repeats); race week, a missed yesterday, Friday long runs and Ramadan get
  their own pools. Ordinary days draw from GENERAL + **DEEP** (7 Dec, his ask: short, punchy, deep — Nietzsche, the
  Stoics, Camus, Kafka, Rilke, Musashi, al-Mutanabbi, al-Shabbi…, real sources and standard translations only). He asked
  not to be shown the list, so don't recite it to him. New quotes go at the end of `ALL_QUOTES` so collected cards keep
  their text. **"another ↻"** on today's quote card (Today + sidebar) swaps it for one from GENERAL + DEEP (`nextQuote`
  sets the `r42k-qskip` cookie = date:count, read by `quoteSkip`; per phone, resets tomorrow).
- **Unboxed (his trial from 30 Dec — "if I don't like it we'll roll back": revert that one commit):** no sidebar. A thin
  top bar floats over every page (`K42Top`: "42k." · spaced-caps tabs on desktop · level + streak · Rooms pill; phones
  keep the bottom nav + "more"). **Today's hero is the road itself** (`.k-hero`, ~88svh desktop / 66svh phone): date ·
  week · phase and days to 42.2 top-left, day arrows top-right, the runner jump-roping on the phase line where today is
  (his ask 30 Dec; tap for today's line), the day's session as one giant
  fitted word along the bottom (`K42Word`: "upper a." / "long run." / "8 km." / "rest."), what it is under it, the
  phase bar as a 3 px edge. Then full-width sections on ink split by hairlines, no cards (`.k-sec`, `.k-head`, `.k-h`,
  `.k-grid`, `.k-big` in `globals.css`). **Order (his call, 30 Dec): the plan → vision → to do + closest → habits →
  last week → quote → you vs you → earned**, and smaller type than the first cut (his ask). **the plan.** =
  a timetable sorted by calendar time; **habits.** = **the whole day on one screen** (2 Jan, his ask: "too much scrolling, everything is
  scattered" — fuel, run, the sit and the line used to be separate sections): seven tiles (7 across on desktop; phones 3
  rows — diet and supplements wide) with the numbers typed **inside** their tile (kcal + net carbs in DIET, protein, km
  in TRAIN + a lift/walk chip, steps; supplements as four chips; FAST and ACV tap), dashed ticks fill themselves; score
  in the corner; one row under them for weight · energy · run time + pace · notes; the carb lookup folded; then "the
  sit." and "the line." side by side (`SitCard compact`, `LineCard compact`, passed in as QuickLog's `extra`); the quote is a
  full-width 90s-night band (`QuoteSky where="both"`); **last week.** = the check-in (`ReviewCard bare`).
  Other pages keep their cards for now (full width up to 1600 px) — they get the same treatment only if he keeps it.
  The old sidebar code (`SideToggle`, `StatusBlock`, `Header`, `PhaseTimeline`) is unused but still in the repo.
- **No emoji, but colour stays (his ask, 1 Dec):** monoline SVG icons (`components/icons.tsx`) and short mono codes
  (habit bars STEP/PROT/…, badge monograms like 21K, <90) instead of emoji. Dark background; colour is welcome on
  phases, rings, XP (violet), charts and status — he tried monochrome and wanted the colours back.
- **Psychology built in (no money needed):** if-then cue per day (`plan.cue` — **no longer shown on Today**, he found it
  unhelpful on 8 Dec; it only goes into calendar event descriptions) · identity line,
  "why" card shown after a missed day or low energy, temptation bundle (settings `identity`, `why_text`, `bundle`) ·
  variable rewards: green days can drop bonus XP and collectible quote cards (`dropFor`, deterministic by date) ·
  free unlocks = background scenes (night, blue hour, overcast — id `rain`: grey December sky with shader clouds, wet
  road sheen, lamp streaks, puddles, rain as thin streaks (his ask 6 Dec; the old point-rain looked like glitches) — Wadi Rum) · goal-gradient "closest" list · "you vs you"
  ghost of the same days last week · fresh-start quotes on Saturdays/phase starts · a single "perfect." moment at 9/9 ·
  jar can fine XP (`jar_mode` "xp", default) instead of money.

- **Motion** (`globals.css`, bottom): slow and quiet — fog-rise entrances (`.stagger`), heading wipe (`.reveal`),
  count-ups (`CountUp`), tick draw, habit-bar sweep, ring draw, chart/sparkline draw, heatmap wave, +xp chip, streak
  flame flicker from 7 (hotter at 14/30), level-up / streak-milestone / card-drop moments (`Moments.tsx`, once each via
  localStorage), badge ring draw, reward shimmer, desktop flashlight glow (`.lit` + `Flashlight.tsx`), haptics on
  Android. The 3D road shows signposts for the next station, drizzles after a missed day, flares lamps on level-up and
  puts up a finish arch in race week. Everything respects prefers-reduced-motion.
- He likes small motivational touches (e.g. the flame flicker) — add them where they fit, quietly.
- **The runner** (`Hood.tsx`, lines in `src/lib/hood.ts`): an original hooded night-runner character (face in shadow,
  two eyes, neon shoes) — NOT a likeness of any real person. Jump-ropes on the phase bar (tap it to hear today's line),
  peeks in from the corner with one contextual line per day (`HoodSays.tsx`), stands in for "you" on the road and in
  empty states. Mood (eyes/posture) follows the day. Lines credited to David Goggins are only his real catchphrases
  ("Stay hard.", "Who's gonna carry the boats?") — never invent quotes for real people.

- **Photos** (`src/lib/photos.ts`, `PhotoUploader`, `PhotoGrid`, `BeforeAfter`): private Supabase Storage bucket `r42k`,
  files under `<user id>/<kind>/<date>/…`, rows in `photos` (kind `checkin` with pose front/side/back, or `vision` with a
  board: physique, runner, ironman, diet, mind). Compressed to ≤1600 px in the browser, shown via signed URLs.
  Check-in photos + then-vs-now slider on Progress; the vision board is its own page (`/vision`) and one vision pin shows on
  Today (`VisionCard`): a fresh one each app open and every 6 h, shuffle-bag so all pins show before repeats. Only his own uploads — never fetch other people's images.
  Each grid tile has a ✕ (tap twice) to delete; the full-screen viewer has delete too.

- **Chapters** (`CHAPTERS` in plan.ts): each phase opens once with a full-screen cover + three rules (`Moments.tsx`).
- **Seasons** (`seasonFor`): the 3D road gets snow mid-Dec → Ramadan, fanous lanterns + a crescent in Ramadan, Eid
  string lights, a red sky in peak week, the finish arch in race week.
- **Posters** (`/poster`, `PosterStudio.tsx`, canvas): Saturday week poster (1080×1920) and an Android lock screen
  (1080×2400, days to 42.2 + the phase bar + quote); saved/shared from the phone. Saturday to-do links there.
- **Contact sheet**: check-in photos as film strips (sprockets, orange date stamps) on Progress.
- **The letter**: an offline task — he writes it by hand and seals it; a to-do (settings `letter_written`) until done.
- **Google Calendar planner**: an Apps Script in *his* Google account (template in `gcalScript.ts`, copied from More →
  Google calendar with the app URL + key filled in) tags each event by title *inside Google* using his calendar words
  (`settings.calendar_keywords`, fetched from `POST /api/calendar/config`; order commute → lecture → lift → run → work,
  else busy) and sends only start/end + tag to `POST /api/calendar/plan`
  (`settings.calendar_key` → user, service-role client, middleware lets `/api/calendar` through). `schedule()` places the
  rest of the Sat→Fri week: work = his Nextwo blocks (first start → last end), else Sun–Thu 9 h starting 7–11 (prefers
  `work_start`, suggests earlier when needed); lectures from "Qafza Lecture" blocks (lifts end 30 min before), else
  Sun/Tue 18:30–21:30 assumed; commute blocks replace the assumed commute; his own "Gym …"/"Run" blocks count as the
  session (`yours`, no duplicate, muscle-group mismatch noted); Wed run home = the commute, Fri long run from 7:00, Saturday
  legs then meal prep, Ramadan lifts ≥ iftar + 75 min / Mon run before iftar / Wed run home ends at iftar (iftar
  approximated in `iftarMin`). Skips what's already logged; never places in the past; reports what didn't fit. Rows go to
  the `schedule` table (Today shows the times). The script rewrites its "Road to 42K" calendar every Saturday 6 AM and on
  the **re-plan** button (server action → script web app `doPost` → app → events). Rest days are deliberately **not**
  scheduled (he said walks on the calendar are pressure). **Any change to the script text → bump `SCRIPT_VERSION` and
  log it in `AppScript.MD`** (he re-pastes + redeploys by hand; More shows when his pasted script is behind). Prefer
  putting new rules in `schedule.ts` so no re-paste is needed.
- **Race-day mode** (`RaceMode.tsx`): takes over Today on 2 Apr (preview at `/race`): clock, splits at goal pace (first
  5 km +10 s/km), gel schedule, kit checklist, "open the letter."

- **No meal-prep planner / recipe pages, no push notifications** (6 Dec): both were built and rolled back at his ask — don't
  re-add without asking. The Saturday meal-prep to-do stays as it was.
- **Carb lookup** (`CarbSheet` under the log's numbers): ~55 common/Jordanian foods with net carbs per usual portion
  (`FOODS`, approximate — MacroFactor stays exact), traps in red; "+" adds that portion to today's net carbs.
- **Saturday check-in** (`src/lib/review.ts`, `ReviewCard`, `answerReview`, tested): on Today from Sat (open until Tue):
  last week's real loss vs the kg/week the goal needs, the habit that slipped most, ONE suggestion → yes/no. Order:
  log more (< 4 days logged) → eat to plan (diet < 5/7, no calorie change) → −150 kcal (ate to plan but < 60% of the
  needed pace; not in keto weeks 1–2, Ramadan or the taper; floor −300) → +150 (> 1.2 kg/week from week 3) → focus on
  the slipped habit (≥ 3 misses, with an if-then fix) → change nothing. Answers live in `settings.reviews` (jsonb);
  a yes's `kcal` is the total change, applied **from the next day** via `planWith`/`kcalDeltaFor` (scoring, Today,
  QuickLog, prep) — history is never re-scored. Rest days never under 2,000.

## Saturday (`/saturday`, 30 Dec 2026)

- **One ritual instead of four (his yes, 30 Dec):** the Sat → Fri week that just ended, in five steps on one page —
  body (42k's `ReviewCard` check-in) → money (bank last week's leftover, payday transfer, extra income splits) → read
  (reading days, books finished, list pace, due lessons via `LessonReview`, next week's pages a day) → life (`WeekReview`
  for the ended week + one moment "from before") → 2027 (the other road + `ReviewForm`). Each step is the room's own
  component in the room's own colours (`.autumn`, `.nights`, `.desk`, `.y-sky` bands); nothing new is stored, every step
  saves through its room's actions. Sticky step nav with ticks and a 0–5 bar; dawn sky (`.sat-sky`). Works any day.
  The life Today card's Saturday button opens `/saturday#life`.

## The money room (`/money`, live 3 Dec 2026)

- Look: **"autumn ride"** (his pick from a photo, 3 Dec) — bottle green `moss`/`moss2`, rust/ember/leaf, wicker,
  cream, chrome (`@theme` tokens + `.autumn`, `.m-card`, `.wicker` jar tracks, falling `.leaves` in `globals.css`).
  Nothing from the fog look or the 3D road. Own layout `src/app/money/layout.tsx`, tabs week · jars · plan.
- Data: `money_settings` (payday 27, weekly 50, week starts Sunday), `money_lines` (monthly budget; `every` months,
  supplements = 30 every 2), `money_jars` (goal jars + the emergency fund; `reward` links shoes/kit/jazzmaster/cello
  to 42k), `money_moves` (casual · income · save · spend_jar · bill). **His real amounts are never in the repo** —
  they were seeded by hand in Supabase; demo mode uses made-up round numbers (`moneyData.ts`).
- Rules (`src/lib/money.ts`, pure, tested in `tests/money.test.ts`): pay cycle 27th → 26th; free a month = income −
  lines − weekly×52/12; each goal jar is "on track" if jars + free × paydays + expected income (future-dated income
  moves, e.g. Qafza) cover every target due up to it; payday split = pace per jar, overflow to the soonest. Extra
  income that arrives is offered as a split on the week page ("it didn't come" deletes it). Splits are tagged in the
  move note (`payday:<date>`, `split:<id>`, `leftover:<week start>`) so they're offered once.
- 3 Dec, round 2 (his asks): **no emergency fund** (family is his safety net — the 800 went to the car); the car down
  payment is the one **priority** jar (`money_jars.priority`): extra income and leftovers are suggested there first
  (`extraSplit`), on-track maths unchanged. Month checklist is **buckets** by group (tick a bucket or open it,
  optimistic). Jars can **move / take out** money (`moveJar`: spend_jar + save, note `move:<id>`). Speed: no backdrop
  blur, still grain, `loading.tsx`, tabs light up on tap, actions revalidate only `/money` + `/`, 42k rewards stream in
  via Suspense on jars. Layout max width 1480 px.
- **One savings account** (his setup, 3 Dec): jars are virtual. The week page's **payday transfer card**
  (`transferPlan`) gives one number to move each payday = what the month frees up, floored to whole JD (works as a
  standing order), split soonest-due first up to each jar's share (left ÷ paydays incl. this one, rounded up), the rest
  to the priority jar. Shows what savings should hold. "I transferred" records it (`payday:<date>`). Extra income
  (Qafza) is a separate arrival card.
- 42k rewards show on their jars (earned / % xp); "bought it" warns if not earned. Money never touches 42k's score,
  streak or green day. Writes: `src/app/money/actions.ts`; UI: `components/MoneyForms.tsx`, `MoneyTabs.tsx`.

## The reading room (`/read`, MVP 3 Dec 2026)

- Look: **"paper"** (his pick, 30 Dec, after the VHS Archive design from the MotionSites skill — its method, not its
  look; replaced "white nights" and **the night canal is gone for good**, his call): warm paper `#e8e2d5` with grain and a
  little foxing, ink `#191612`, one accent **bottle green `#1f4a36`** (his pick), full width (36 px sides), a thin top bar
  of spaced capitals ("HAMZEH ——— READING ROOM", tabs TODAY · 2027 · SHELF · VAULT · LISTEN, a burger = the room
  switcher; phones get the tabs as a row under it). The old read tokens are **re-pointed inside `.paper`/`.nights`**
  (snow → ink, night → paper, lamp → green, lilac → green, mist → muted, gild → old brass), so every read component kept
  its classes; `.r-card` is a flat paper sheet with a hairline. Fraunces for titles (`.p-h`, green), Inter Tight caps
  labels (`.p-lbl`), Instrument Serif on spines. Behind it all, a **giant halftone Arabic word** (`.paper-word`, Kufi 900,
  dot screen): one of 21 "intellect" words a day (`src/lib/readWords.ts`, `wordFor`; `PICKED` = his 8 from 30 Dec: عقل بصيرة
  فضول وعي إدراك نُهى تفكّر (reflection) تأمّل (contemplation)) on the left with its English word in spaced caps under
  it, ٢٠٢٧ on the right (desktop). Clicking any book on the shelf opens its page (a book further along comes to the front
  first, ~0.5 s, then the sheet grows out of its cover).
- **The shelf** (`components/Bookshelf.tsx`, CSS 3D, no three.js; pure rules in `src/lib/shelf.ts`, tested in
  `tests/shelf.test.ts`): books on a curved arc receding into depth (spines smaller/darker/tighter toward the edges,
  thickness from page count); the front book turns 90° to show its cover. Drag, the arrows, ←/→ (when hovered/focused),
  sideways scroll or a click on another book move it (a spring, one rAF loop while on screen); the title/author/status
  lines swap with a mask slide; the normal pointer over the books (the custom ring cursor was removed at his ask); clicking the front book grows a paper sheet
  out of the cover and opens `/read/book/[id]`. Spines and fallback covers are generated (cloth colour + one of three
  typeset styles, steady per title — `CLOTH`, `hash`); his chosen cover (`book.cover`) is used when there is one; a
  reading book has an oxblood ribbon; unread 2027 books are paper **proof copies**. Below the caption: a **status row**
  (four cells, server-rendered per page) and a **ruler** — pages of the front book with a dot where he is and a ring at
  today's mark (`mark` = current + today's share), or on 2027 the months Jan → Dec with his finished books as small dots
  and a TODAY mark. Pages: **Today** = `todayShelf` (finished in the last ~75 days · audiobooks · the month's long book in
  front · other books in hand · the next 7 on the list); **2027** = `yearShelf` (all 36 in reading order); **Shelf** =
  `wholeShelf` (done · in hand · the pile). Everything else on those pages sits below the hero, restyled by the tokens.
  The **book page** sets the title big in green beside its big cover (`ShelfCover … bs-big`, `asShelf`/`planAsShelf`).
  `ReadBits.Cover` draws the same cloth covers everywhere small. The home card and the Saturday read band wear paper too.
  The owl and the charts were recoloured to the paper palette.
- **The 2027 list** (`/read/list`, `src/lib/readPlan.ts`, tested in `tests/readPlan.test.ts`; his list, 29 Dec):
  12 long books (one a month) + 24 short (two a month: 1st–15th and 16th–end) = 36, plus a 9-book bonus shelf
  (`MY_2027`, page counts approximate). Table `read_plan` (year, month 0–12, slot long/short/bonus, title, author,
  pages, book_id, sort); "load my 29 Dec list" seeds it once and sets `year_books` = 36. A plan item is done when its
  book (linked by id, else by normalised title) is finished. Start from the list → a shelf book due at its slot's end;
  "finished it" marks it done without logging pages; move to another month / swap long↔short / take off the list.
  **Drag and drop** (`PlanBoard.tsx`, @dnd-kit, touch via a grip handle; his ask 29 Dec): two lists — long books take
  Jan → Dec in order, short books two a month; dragging across makes a book long or short; `reorderPlan` rewrites
  month/slot/sort. March's long book is Morning Star; The Book of Five Rings is a short one (his call, 29 Dec).
  Pace = done vs the windows elapsed (kind words: ahead · on pace · a little behind · behind; never red); this
  month's three with pages a day; past slots "carried over · no rush"; charts (books by month, pages a week Sat–Fri);
  **milestones** dress the owl (first book → glasses, a full month → scarf, Red Rising ×6 → red ribbon, Camus trio → gold
  sun, Dostoevsky ×9 → ushanka, 12 long → lantern, 36 → gold quill). Each milestone also has a **real-life treat for his coffee corner / reading corner** (cheap but worth
  having: bookmark → mug → V60 → beans → reading lamp → throw → **a Kindle or PocketBook e-reader at 18 books** (his ask,
  29 Dec; ~100–150 JD) → hand grinder + gooseneck kettle → a small shelf; rough JD prices), ticked "I had it" (`read_settings.treats`). **Book fair rule (his, 29 Dec):** every book finished in the
  reading year earns one book at the Amman book fair in October (`fair()`, `read_settings.fair_bought` counts the ones
  bought; "I bought one" / undo).
- **Every book has a page** (`/read/book/[id]`, his ask 30 Dec; id = a shelf book **or** a 2027-list item — `getBook`
  resolves either via `linkFor`): where you're at (progress, today's share, `bookStats`: days in, reading days, per day,
  when it lands at this pace, log + book actions), then tabs **notebook · notes & quotes · takeaways · progress**. A list
  book with no shelf row shows "start reading it" / "open its notebook" (`openPlanned` → `ensureBook`, queued). Titles
  link here from the list (this month, carried, bonus, the board's "open its page"), Today's reading cards, the shelf
  and the vault (never inside another link — the Today 2027 card is itself a link).
- **The notebook** (`src/lib/notebook.ts`, tested in `tests/notebook.test.ts`; the Notion "book summary" idea for every
  kind of book): mode **ideas** (non-fiction) · **story** (novels) · **a life** (memoir/biography/history) —
  `guessMode` until he picks (the first words save it). Sections by phase **before · while reading · after**
  (`phaseOf(status)` opens the right one): why now, what I hope for · frameworks, key lessons, who's who, the story so
  far, timeline, predictions, questions · three sentences, what it's really about, scenes, how it felt, teach it,
  impressions, who should read it, related & next — plus the book's own `takeaway`/`change` and a 1–5 rating. Table
  `read_notebooks` (pk user+book, `fields` jsonb), autosaved via the shared `useAutosave` (`components/useAutosave.ts`,
  also used by the life room).
- **Takeaways** (`read_takeaways`): lessons written as something to do, tagged "for" (Tal3at, my product, teaching, 42k,
  me — his own labels come back as chips, `forLabels`), status not tried / trying / it's mine now / let go. Due ones
  (≤ 2) come back on Today ("lessons to use": I used it ×2.5 ≥ 3 days, not yet → 3 days, it's mine now → retired;
  `reviewTakeaway`); the vault groups them "by what they're for" (`byUse`). Quotes and running notes are the existing
  `read_highlights` (quote/highlight vs note/thought), filtered per book.
- **Bonus books** (his ask 30 Dec): "+ add a bonus book" on the bonus shelf (`addBonus`: book or audiobook in hours,
  optional "I'm reading it now"; links an existing shelf book with the same title, e.g. a Spotify audiobook, instead of
  copying). A shelf book that isn't on the list gets "put it on the 2027 bonus shelf" on its page (`bookToBonus`).
- **The owl** (`Owl.tsx` SVG + `OwlSays.tsx`, lines in `src/lib/owl.ts`): an original owl on a stack of books, blinks,
  wears its earned gear; mood proud (finished a book today) · happy (read today) · sleepy (3+ quiet days) · calm. Its
  lines are its own words (no quotes put on real people); tap for the next one. On the 2027 page and Today.
- **Forgiving on purpose (his ask):** no streak to break, no red, no money rewards. A reading day = 20 pages or 15 min;
  the week shows dots; "chapters" (every 1,000 pages) instead of levels; marks (badges); "let it go" for books that
  don't deserve the end. Past a finish date, it slides quietly ("no rush").
- **Three books a month (his rule since 29 Dec), read on his days (1 Jan 2027, his ask):** the **long book every day**;
  every book that isn't long (**short books and audiobooks**) only **Sunday → Thursday**, so each takes **10 reading
  days** (`isReadingDay(d, kind)`, `SPLIT` week/audio = 10; `defaultTarget` = the 10th reading day; list books still end
  with their slot). On Fri/Sat a short book's share is 0 and Today says "Rests today — Sunday to Thursday" (unless he read
  anyway). `weekShare` (tested) = a book's per-day share at the week's start × its reading days that Sat → Fri week —
  the home weekly list shows **one item per book in hand** ("the long book · every day" / "short book · Sun → Thu"),
  the daily list only the books whose day it is. Podcast episodes keep every day (`today(…, everyDay)`). Today's
  share = left at the start of today ÷ reading days to the target; past it, length ÷ 30 or 10 and the date slides.
  Audiobooks are typed in hours, stored as minutes. Episodes carry `current/started/target/today_on/today_min`
  (started on first log or "start"). Tested in `tests/read.test.ts`.
- **Reading year:** he started in Dec 2026, so December counts toward 2027 (`readingYear`).
- **No candle, no timer** (his ask, 30 Dec): the candle timer, its themes and `CandleGL.tsx` are gone, and so is "draw from
  the pile" (the old work-week/weekend split). Don't bring them back.
- **Today's hero** (30 Dec): the month's long book from the list (`list.month.rows` slot long) — big floating cover
  (`.r-hero-cover`, sheen), count-up pages today, a road bar with a glowing head (`.r-head`), one cell per day of its
  window lit on reading days (`.r-day`), quick log; not started → "start reading it" (`PlanOpen startOnly`). Other
  reading books sit below it. Icons: `components/ReadIcons.tsx` (monoline, tiny CSS animations `.ri-*`, all off under
  reduced motion); `RLabel` = section label with an icon; tabs carry icons too.
- **Old finish dates** (30 Dec bug: "310 pages today" on Monte Cristo — a target stored under the old weekend rule):
  `effectiveTarget` (readPlan.ts, tested) reads every reading book's target through today's rules — a list book ends
  with its slot, anything else gets at least the three-a-month length (a later target he set stays).
- **He picks the week's podcast himself** (1 Jan 2027, his ask: "don't take it automatically"): `read_episodes.pick_week`
  = the Saturday (or month's 1st) it was picked for (`pickEpisode`, "pick for this week" / "this week ✓" on the listen
  page and on Today when nothing is picked). `listening()` plans **only picked episodes** (split over the days left in the
  week, every day); `one` = the picked one he's furthest into; `needsPick` when none → Today shows "Pick this week's
  podcast" with the first four of the queue, and the home weekly list shows "pick this week's podcast". Nothing from
  the queue is ever suggested as "next" any more. An episode heard to the end but never marked done counts as done
  (`heard`); the Spotify sync treats "within a minute of the end" as finished.
- **Book search** (`/api/read/books`): Open Library + Google Books together, merged, de-duplicated and ranked (exact
  title, edition count; summaries/study guides/colouring/manga pushed out). **Covers are never chosen for him** (his ask:
  "I've never seen this cover"): `CoverPicker` shows the real editions' covers (`/api/read/covers`: Open Library work
  editions, English first + Google Books), the plain typeset cover (`Cover large`, sized with container units), or a
  pasted https link; "change cover" on every book page (`setCover`).
- Tables `read_settings`, `read_books`, `read_sessions`, `read_highlights` (spaced resurfacing: keep ×2.5, again → 1 day;
  3 a day on Today), `read_episodes` (podcast queue, "for a run" ones come up on Fridays). Writes in
  `src/app/read/actions.ts`, UI in `components/ReadForms.tsx` + `ReadBits.tsx`.
- **Spotify (3 Dec):** his own Spotify app (Development Mode, Premium; env `SPOTIFY_CLIENT_ID/SECRET`), sign-in at
  `/api/spotify/login` → `/callback`, tokens in `spotify_links` (server-only reads). He picks two playlists: one is the
  **podcast queue** (playlist order = queue order; removed in Spotify → leaves the queue, listened ones stay), the other
  holds **audiobooks** (Spotify only allows audiobooks in audiobook-only playlists) or "library" = saved audiobooks.
  Spotify's resume points move progress forward only (`spotifyPlan.ts`, pure + `tests/spotify.test.ts`); audiobook
  minutes become reading sessions. Playlist items don't carry an episode's `resume_point`, so the sync fetches each
  unfinished episode (`/episodes/{id}`, 5 at a time) — fixed 8 Dec, podcasts hadn't been tracking. Spotify episodes fold
  their "+10 min" buttons under "log by hand" (`EpisodeLog spotify`). Sync on "sync now", after saving playlists, and in the background when the room
  opens and the last sync is >10 min old (`SpotifyAutoSync`). Feb 2026 API: `/playlists/{id}/items`, items readable only
  for playlists he owns/collaborates on.
- Lookups: `/api/read/books` (Open Library → Google Books; optional `GOOGLE_BOOKS_KEY`), barcode scan via the browser's
  BarcodeDetector; `/api/read/podcasts` (Apple's free podcast directory). Episodes open in Spotify via a search link —
  Spotify API sign-in is a later step (he has Premium; dev mode allows it for personal use).
- **Highlights → 42k:** only ones he ticks "use as a 42k quote card" (optional per highlight); `ownQuotes()` feeds
  `quoteFor(…, { own })` on every other ordinary day, credited "— Author, Title". Never his words put on real people.
- App shortcuts in the manifest: log pages, new highlight, 42k today, log a spend. Demo data uses invented books/authors.
- **Speed (6 Dec, his complaint "SO SLOW"):** Spotify sync and the playlist list are plain routes (`/api/spotify/sync`,
  `/api/spotify/playlists`), never server actions — actions run one at a time, so a sync used to hold up every log.
  Sync writes only changed rows, in parallel, and refreshes the page only if something changed. The Listen page no
  longer calls Spotify while rendering. Logging is optimistic (`LogReading` + `useOptimistic`) and writes the session and
  the book together.

## The cello room (`/cello`, live 14 Dec 2026)

- **Knowledge first, practice later (his ask, 14 Dec):** before any practice log, the room is a study path through four
  Robert Greenberg (Great Courses) audiobooks he listens to on Spotify: Fundamentals of Music (16), How to Listen to
  and Understand Great Music (48), 30 Greatest Orchestral Works (32), 23 Greatest Solo Piano Works (24) = 120 lectures.
  Goal: know the music, the stories and the pieces well enough to talk to musicians endlessly.
- **Cards:** 748 built in (573 lecture cards + 88 terms + 50 composers + 37 stories, unlocked as lectures are heard) **plus his own** (takeaways → cards).
- **Content is mine, in my own words** (`src/lib/cello/*.ts`): `fund.ts` and `listen.ts` built from his two guidebook
  PDFs (never copied text); `orch.ts` / `piano.ts` from general knowledge — no guidebooks; their lecture lists are
  labelled "my own (not Greenberg's)" where his course's order may differ. Each lecture: gist, pieces (`pieces.ts`,
  Spotify search text), 4–6 cards, 2–3 quiz questions, terms / composers / stories it unlocks (`world.ts`: eras,
  ~50 composers with influences, ~95 glossary terms, ~37 stories — legends called legends, 8 form templates).
- **The path** (`PATH` in `path.ts`): Fundamentals first, How to Listen as the spine, orchestral and piano lectures
  slotted in where the spine reaches their era. Tested in `tests/cello.test.ts` (120 unique, all refs resolve).
- **The 10 ideas he said yes to:** path map (era dots) · flashcards (SM-2 `review`, ≤ 15 new a day, again → tomorrow)
  · quiz per lecture (best kept; taking it marks the lecture heard) · passport stamps (a piece heard in full + one
  line + stars) · name that piece (`/api/cello/play`: Spotify Connect plays a clip from 20–65 % into the track on his
  phone; Premium + playback scopes) · live form maps (tap section starts, timeline saved) · stories + 60-second
  recorded tellings (MediaRecorder → `r42k/<uid>/cello/<story>/…`) · ear trainer (Web Audio: intervals, chords,
  cadences, major/minor, 3 levels) · cello thread (`CELLO_THREAD`) · composer cards + growing glossary (unlock as
  lectures are heard). His own takeaways per lecture → his own cards (`cello_mycards`).
- **Pre/post quizzes (his ask, 14 Dec — the pretesting effect):** before a lecture is heard, its page shows only the
  title and a **pre-quiz** of the same questions (`Quiz mode="pre"`): guesses only, no answers shown, first attempt
  saved once (`savePre` → `pre_score/pre_total/pre_on/pre_picks`). Gist, music and cards stay hidden until then
  (`?skip=1` skips). After the guesses, a "listen for" card lists the questions. The **post-quiz** (after listening)
  shows right/wrong + why, "← your guess before" per question, and before → now on the score. The cards are the
  delayed retest.
- **Spotify:** the existing sync also reads audiobook chapters; a Greenberg course (matched by title, `courseFor`)
  marks lectures heard when a chapter is fully / ≥ 90 % played (`heardFromChapters`). Needs the courses in his
  audiobook playlist or saved audiobooks. Scopes now include `user-read-playback-state` + `user-modify-playback-state`.
- **Look: "oxblood" dark academia** (his ask 30 Dec: "the most renaissance dark academia" — he disliked burnt wood;
  Renaissance Film's *method* from the MotionSites skill, not its look; **oxblood, not red**, his pick): every page opens
  with an oxblood velvet band (`.c-ox`, `CelloHead`: lede top-left, a manuscript hung on it, a huge Instrument Serif title
  fitted to the width — `FitTitle`; the path page gets the full-height hero "Violon*cel*lo", lecture pages a big heading),
  then ink `#0d0806` with candlelight (a glow that follows the pointer and flares on a right answer — the old `pluck`
  event; `CelloChrome`) and gilt `#c9a35b`. Old token names are re-pointed in `@theme` (amber → gilt, varnish →
  oxblood-red, bone `#f3eada`, + `oxblood`/`gilt`). Header: an "H/C" ellipse mark (→ home), spaced-caps tabs (a row on
  phones), a "Rooms" pill (`RoomSwitch variant="pill"`). The path page: a **folio** for the next lecture (drop cap,
  "in the margin": the pieces before the guesses, the questions after), today's **deck** of parchment cards, the four
  courses, the eras as **paintings in gilt frames** (lecture dots link to `/cello/l/[id]`, the next one breathes),
  composers as **laurel medallions** (`CelloMedallion`, monograms; met ones gilt, the next six faint), the cello thread as
  a printed **programme with wax seals** (stamped pieces), an oxblood closing with the room's three rules. Sections rise
  in (`.c-rv`), all still under reduced motion. Cormorant Garamond for prose, Instrument Serif for titles.
- **Manuscripts** (`Manuscript.tsx`, his ask 30 Dec: "old hand-written rare pieces of music as paintings"): SVG pages
  of real music copied out by hand — deckled, foxed paper, sepia ink with a quill wobble (displacement filter), ink that
  writes itself in when it scrolls into view. Bach Suite No. 1 Prelude (bars 1–3), Beethoven 9 finale theme (as cellos
  and basses first play it, D major), Dvořák 9 Largo theme (transposed), and a chant-book Kyrie in square notes (labelled
  "drawn for the room, not a real folio"). Framed in gilt or pinned. **Never fake an autograph or signature** — each
  label says what it is and that it's a copy. No engraved score or note boxes in the hero (he said remove them).
- **"one bar a day."** (1 Jan 2027, his ask — the first practice piece): Bach Suite No. 1 in G, BWV 1007, one bar a
  day: practised slowly, memorised, repeated, joined to the bars before. Bar counts without repeats in `SUITE`
  (`src/lib/cello/bach.ts`, tested in `tests/bach.test.ts`): Prélude 42 · Allemande 32 · Courante 42 · Sarabande 16 ·
  Menuet I 24 · Menuet II 24 · Gigue 36 = **216** (check against his edition; change `SUITE` if his score differs).
  Table `cello_bars` (pk user+piece+bar, `learned_on`, `known`). `BachBar` is the first section on the path page, right
  after the hero: today's bar as the heading, a four-step ritual to tick (slowly with the score · from memory · join
  it · once more, singing — per phone in localStorage, not stored), "bar n learned" (`learnBar`, today only, "take it
  back"), "I already know some" (`knowUpTo`: marks bars known — they count toward the 216, not the run), bars n/216,
  **in a row** + longest, this week's Sat → Fri dots, the suite as seven boxes sized by their bars, and the finish date at
  one bar a day. **He asked for a streak here, so this is the cello room's one counted run** — still kind: a missed day
  restarts only the run, never the bars, no red. Feeds the home lists (daily "bach · prélude, bar n", weekly "one bar
  of Bach a day" n/7) and the 2027 goal (source `cello.bach` = bars/216; a goal with "bach" in its title and no source
  reads it automatically).
- The 3D strings (`CelloStrings`/`CelloBackdrop`) are gone (30 Dec), and so is the moving/still/off switch.
- **Forgiving, like read:** week dots, no streak, no red; never touches 42k's score, streak or green day.
- Tables `cello_lectures`, `cello_cards`, `cello_mycards`, `cello_stamps`, `cello_compares`, `cello_tellings`,
  `cello_maps`, `cello_ear`. Data `src/lib/celloData.ts` (demo: first 12 lectures heard). Writes
  `src/app/cello/actions.ts`; UI `components/CelloForms.tsx`, `CelloStudy.tsx`, `CelloPlay.tsx`, `CelloRecord.tsx`.
  Client components must not import `path.ts` (it pulls in all 120 lectures).
- Later (SECOND-BRAIN.md): the practice side — tuner, metronome, pieces, a recording a week.

## The 2027 room (`/2027`, MVP 22 Dec 2026)

- **What:** his 2027 goals, their milestones, and the Saturday review (his ask, 22 Dec: "a room to track everything,
  milestones, make sure I'm on track"; MVP first, fix over time). Pairs with his Claude Doc "Who I am on 1/1/2028"
  (journaling prompts + his first-draft list). The **life** room (a moment a day) is separate.
- **Look: "night almanac"** (my pick, he asked for "aesthetic of course"): the year as a star chart — midnight blue
  `abyss`/`vault`/`orbit`, gilt engraving `gilt`, `ivory` type, one `dawn` ember for "now", `haze` for quiet text
  (`@theme`, `.y-*` classes at the bottom of `globals.css`); Instrument Serif (`font-instrument`, `.y-title`) for titles;
  `Y27Sky` (SVG star field, a made-up constellation, astrolabe rings) is the fallback/first paint.
- **The night sky** (`Y27Night.tsx`, three.js, client-only via `Y27Backdrop.tsx`; his ask 22 Dec): you stand inside a
  slowly turning celestial sphere (~4,200 twinkling stars, a full turn every ~9 min, tilted pole), a faint milky band laid
  to cross the view, a gilt armillary sphere (equator with ticks, meridian, ecliptic at 23.4°, a dawn dot at its heart)
  turning in the upper right, and a shooting star every ~9–23 s (the first within seconds). Gentle pointer parallax on
  desktop. ~30 fps, dpr ≤ 1.5, paused when hidden, still frame under reduced motion; footer switch "sky: moving · still ·
  off" (localStorage `y27-bg`); no WebGL → the SVG sky stays.
- **The main page (redone 31 Dec, his ask: "a cleaner bird view of the year, not just bordered cards, more graphs,
  prioritized goals, full width"):** full width (`.yy-pad`, max 1800 px), no cards — sections split by hairlines
  (`.yy-sec`, `YSec` in `Y27Charts.tsx`). Order: **hero** (day n / 365, the pace sentence, four stats, a ribbon of the
  53 Sat→Fri weeks — reviewed ones gilt, quarter reviews marked, this week in dawn) → **first.** (priority-one goals big:
  %, a bar with an ivory "should be" tick, days left, next milestone) → **the year.** (`YearMap`: every active goal as a
  bar from Jan to its due date, grouped by priority, fill = progress, tick = expected, diamonds = milestones, dawn line =
  today, dashed quarter lines) → **graphs.** (`PaceChart` done vs time used, `AreaBars`, `MonthBars` milestones by
  month, `ReviewLine` Saturday score average) → **next stops.** + **saturday.** (review link, done/let-go chips) → add.
  The dial (`Y27Dial.tsx`) is no longer on the page (file kept).
- **Priority** (`y27_goals.tier` 1 first · 2 steady · 3 when there's room; `TIERS`, `guessTier`, `tierOf` in y27.ts,
  tested): null = a guess from the title until he picks on the goal page (`TierPicker`, `setTier`). `GoalView` carries
  `rank` (the tier in use) and `e` (expected progress today).
- **Rules** (`src/lib/y27.ts`, pure, tested in `tests/y27.test.ts`): progress = done → another room's reading →
  manual counter (value/target) → milestones ticked → last review score/10 → unmeasured. Expected = even pace from
  1 Jan (or when the goal was set) to its due date. Pace words are kind: ahead / on pace / needs a nudge / not started /
  score it / done / let go — no red, no streak; never touches 42k.
- **Sources** (`y27Data.ts`, each room read on its own so one failing never breaks this one): `42k.race` (longest run
  / 42.2), `42k.weight` (start → goal weight), `read.books` (books this reading year / `year_books`),
  `cello.lectures` (/120), `money.jar:<id>` (jar balance / target). Whitelisted by `isSource`.
- **"If I don't" (22 Dec, his ask — the second half of Peterson's Future Authoring):** each goal has `avoid`, the life
  he'd have on 1 Jan 2028 if he lets it slide all year (his ask: one year, not 3–5), written by him (never pre-filled). Shown under the "why" on the goal page
  (dawn rule), and up to 3 of them ("the other road", nudge goals first) above the Saturday review. The doc has a
  matching Part 2b and the goal formula ends "If I don't: …".
- **Review:** weeks run Sat → Fri like 42k (`weekOf`); four questions; a 1–10 per goal (shown open on the quarter
  Saturdays 27 Mar, 26 Jun, 25 Sep, 25 Dec; optional otherwise). One row per week (upsert).
- **The jiu-jitsu year** (2 Jan 2027, his ask — skills and attendance, **no belts or competitions** on purpose):
  `BJJ_PLAN` in y27.ts = 78 classes (one a week to June, two a week after) on the goal's manual counter + 15 milestones
  (four classes in January / never two weeks missed, calm under a heavy top, closed guard, escapes from mount, side
  control and back, 26 classes, a sweep, holding top, a pass, taking the back, a submission from top and from guard, a
  takedown, five-minute rounds). `loadBjjPlan` uses his jiu-jitsu goal if one matches `BJJ_TITLE` (keeps his title and
  count, adds only missing milestones) or creates "Jiu-jitsu: never quit"; offered as "ready-made" on the 2027 page and
  on a jiu-jitsu goal's page until loaded.
- **Side quests** (2 Jan 2027, his ask — "room redecoration", "an online reading circle: weekly 2–4 hour reading
  challenges to recover attention span, that could grow into book clubs and meet-ups"): goals with `y27_goals.side` =
  true. For the fun of it: **no pace, no "should be", no priority, no Saturday score, not on the year map, the graphs,
  the hero counts, next stops or the home lists** (`getY27` splits `goals`/`active` = main from `quests`; `all` = both,
  used by the goal page). Stage instead of pace (`questStage`, tested): an idea → on it (a step ticked or the counter
  moved) → done · let go. The "side quests." section on the 2027 page (after next stops + saturday): tiles split by
  hairlines (`.yy-q`) with the area, stage, pitch, step bar, a counter if it counts, and the next three steps ticked
  in place (`QuestSteps`, optimistic); "a new one" (`AddQuest`: name, area, optional by) and **ideas** — ready-made
  quests with their steps (`QUESTS` in y27.ts: redecorate my room · the reading circle (40 challenges + 9 steps) · Dana
  to Petra on foot · a night in Wadi Rum · a new corner of Jordan a month (12) · chess properly · play the Prélude for
  someone · Sanderson's writing lectures · one second a day · Berserk on the shelf (12)), one tap each (`addReadyQuest`,
  once per title). Any goal can move either way on its page (`SideToggle` / `setSide`). Missing column → actions say
  which SQL line to run.
- **His list:** `MY_LIST` (20 goals from 22 Dec with suggested milestones) loads once into an empty room
  ("load my 22 Dec list"); money goals link to jars by name. Tables `y27_goals`, `y27_milestones`, `y27_reviews`.
  Writes `src/app/2027/actions.ts`; UI `components/Y27Forms.tsx`, `Y27Dial.tsx`, `Y27Sky.tsx`, `Y27Tabs.tsx`.
  Home shows a 2027 card and a "2027 next:" line. Later ideas: the daily Storyworthy line, a timeline view, reminders.

## The life room (`/life`, live 29 Dec 2026)

- **What (his ask, 29 Dec — a pasted "Storyworthy room" brief):** a moment a day + a story workshop: capture → find the
  story → shape it → keep versions → tell it out loud → library. SECOND-BRAIN.md's planned "life" room, built from
  his brief. All prompts, coach questions and checks are written fresh in `src/lib/life.ts` — nothing copied from the
  book.
- **Look: "lamp-lit desk"** (my pick; brief: warm, literary, calm, private, readable, restrained): a walnut desk at night
  (`.desk`, one warm lamp pool top right) with cream paper sheets (`.sheet`, `.sheet-dim`), ink `quill`, `pencil` greys,
  a typewriter-ribbon red `ribbon` (the full stop, focus, the active question), `ochre` (seeds), `sprig` (told)
  (`@theme` + the `.l-*` classes at the bottom of `globals.css`). **Literata** (`font-literata`) for everything he
  writes and reads; Courier Prime labels. No 3D background, on purpose — nothing competes with the writing.
- **Today** (`/life`, `?d=YYYY-MM-DD` for a missed day — never the future): one entry per day (`unique (user_id, date)`).
  Free writing first; title optional; an optional question ("stuck? a question", `promptsFor`, steady per day, "another").
  Details folded away: when, where, who (+ "keep these names private" → initials on lists, search skips them, the
  themes leave them out), feelings (chips + his own), senses, tags, "is there a story here?" status, a note for next
  time. **Autosave** (`useAutosave` in `LifeBits.tsx`): ~0.8 s after typing stops, one save in flight, flushes on
  tab-hide/pagehide, a quiet "saved · 21:04" mark, "not saved yet — try again" on failure; a copy sits in
  localStorage (`life-draft:<date>`) until the server confirms, offered back ("put them back") if it never got there.
  Autosaves don't revalidate (typing stays smooth). A 14/21-day strip of days (filled = kept, dashed = blank, tap to fill
  in), "welcome back" after 3+ quiet days, seeds waiting, one moment "from before", the calendar reminder.
- **Statuses:** none ("just a day") · seed · progress ("still exploring") · ready · told.
- **The workshop** (`/life/m/[id]?t=coach|shape|versions|practice`; the original stays in the left column the whole
  time): **coach** = `COACH`, nine questions one at a time (want, obstacle, stakes, the turn, before, after, details,
  what to leave out, why tell it), answers saved in `coach` jsonb, "still open" `gaps()` phrased as questions — **it never
  writes or suggests content**; **shape** = five `BEATS` (orient, situation, build, turn, ending) with his own coach
  answers shown under each ("start from my words" copies his words only), then a story version and a spoken version
  with plain `checks()` (words, minutes at 140 wpm, long opening, long sentences, "and then" count); **versions** =
  "keep this version" (label optional) → `life_versions`; compare = word diff (`diffWords`); **restore keeps the
  current text as a "before restoring" version first** — nothing is ever lost; **practice** = cue (beats / spoken / no
  notes), aim 1/2/3/5 min, timer, optional recording (MediaRecorder → private bucket `r42k/<uid>/life/<entry>/…`,
  signed URLs), then five kind `REVIEW_QS` (yes / not yet — never a score), a note, "I told this to someone" → told.
- **Library** (`/life/library`, `?v=seeds|themes`): client-side search + filters (status incl. "any story", tag, person,
  feeling, place, date range — `filterEntries`), seeds board (seed → exploring → ready → told), "what keeps coming back"
  (`themes`: counts of anything seen twice — counted, not interpreted), "download all (.md)" (his own backup, built in
  the browser).
- **The week** (`/life/week`, `?w=`): Sat → Fri like the other rooms; every day listed (blank days: "anything from this
  day? +"), status chips per moment, ★ "the one from this week", a line about the week → `life_weeks`; one older moment
  resurfaced (`resurfaceOne`: ~a year ago, else ~a month ago, else any older); earlier weeks' picks. The Today card
  nudges it on Saturdays.
- **Gentle on purpose:** no streak, no red, no counts of missed days, nothing pushed. Reminder = a daily .ics event he
  downloads at a time he picks (`reminderIcs`, Asia/Amman) — it lives in his calendar, not the app. Privacy screen
  (footer, per phone, `html[data-life-veil]`): list text blurs until tapped. Deleting a day asks twice and removes its
  recordings. No AI and no outside services — nothing leaves Supabase.
- Tables `life_entries`, `life_versions`, `life_tellings`, `life_weeks` (RLS own rows; the block at the end of
  `schema.sql`). Missing tables → the room shows a "run the SQL" sheet and the home line says so. Pure rules
  `src/lib/life.ts` (tested in `tests/life.test.ts`), data `src/lib/lifeData.ts` (demo: invented moments), writes
  `src/app/life/actions.ts`, UI `components/LifeBits.tsx`, `LifeCapture.tsx`, `LifeWorkshop.tsx`, `LifePractice.tsx`,
  `LifeLibrary.tsx`, `LifeWeek.tsx`. Manifest shortcut "Moment" → `/life`. Home: a live card + a "life" line.
- **Storyworthy tips (his ask, 29 Dec: "put in tips from Matthew's book"):** `src/lib/storyworthy.ts` — the book's
  ideas in my own words (no text from the book; he didn't upload it), grouped in `GUIDE` (find stories every day · the
  heart of a story · stakes · building · telling). A **guide** tab (`/life/guide`, anchors per tool) and `BookTip`
  (LifeBits: "from the book · name — one line", tap for how + link) wherever each is used: Homework for Life on an
  empty page; "stuck?" offers a question · first/last/best/worst (`flbwFor`, a subject a day) · crash & burn (10-min
  timer); every `COACH` question and `BEATS` beat has a `tool` id (tested to resolve); the stakes toolbox on shape;
  forward movement / start opposite under the story version, dinner test / present tense under the spoken one;
  `weakOpening()` flags "so…", "this is a story…", a question to the listener, the weather (flag only, never a rewrite);
  "and then" ×2+ asks for a "but"/"therefore"; practice gets a "first & last lines" cue + memorise/dinner/hourglass/end
  tips; the week asks for the five-second moment.
- **Stories from any time (his ask, 29 Dec):** `life_entries.kind` = `day` | `memory`, plus `happened` (free text, "summer
  2014"). Days stay one per date via a **partial** unique index (`life_entries_one_day … where kind = 'day'`), so
  `saveDay` finds-then-updates/inserts (PostgREST can't upsert onto a partial index; the client passes the id once it
  has one). Memories: `/life/memory` (new until the first keystroke, then `?id=` via replaceState; `saveMemory`), dated
  the day written (for sorting) but never filling a day — `daysOnly()` for the strip, the week and the home line. Library
  shows "from any time · <happened>", a kind filter (`?k=memory`), "just a memory"; the workshop works the same.
  Entry points: "+ a story from any time" by the day strip, a card on Today, the library.
- **Pictures** (2 Jan 2027, his ask: "a picture (or pictures) so each day has a snapshot I can look at the end of each
  week / month / year"): table `life_photos` (date, path, thumb, caption, cover; RLS own rows; block at the end of
  `schema.sql`). Pictures belong to the **date**, not the entry (a day can have pictures and no words; deleting the words
  keeps them). The browser compresses each file twice (≤ 1600 px + a ≤ 480 px thumb, `compress` exported from
  `PhotoUploader`) and uploads to `r42k/<uid>/life/photos/<date>/…`; `addLifePhoto` checks the path and never takes a
  future day. The day's picture = the starred one (`setLifeCover`), else the first (`coverOf`). Pure rules
  `src/lib/lifePhotos.ts` (tested in `tests/lifePhotos.test.ts`: `byDay`, `coverOf`, `reel`, `monthWeeks` Sat → Fri,
  `daysWithPictures`); data `getLifePhotos(from, to)` in lifeData (signed URLs, demo = soft colour fields, no people).
  UI `components/LifePhotos.tsx`: **"the day in pictures"** sheet under the writing on Today (thumbs, the cover ringed in
  ribbon, "a line under it", + add pictures, several at once); **`WeekStrip`** (seven days, the day's picture in each) on
  the week page and in the Saturday ritual's life step; **album** tab (`/life/album`): a month as a Sat → Fri calendar of
  pictures (`?m=YYYY-MM`; empty past days open that day's page) and the year at a glance (`?y=YYYY`, twelve little
  calendars, tap a month). **`Viewer`**: full size, ← → / swipe, Esc, step through the week or month; star as the day's
  picture, add/change the line, remove (tap twice — deletes the files too); portalled to `<body>`. All thumbs wear
  `l-veil`, so the privacy screen blurs them.
- Later ideas: transcription of rehearsals, highlights from the read room as prompts.

A Secret Santa page for his friends lived at `/santa` on 15–16 Dec 2026; removed entirely at his ask (code, photos,
tables — schema.sql now drops them). The red Santa-hat site icon and the "htc" title stayed.

## Code map

- `src/lib/plan.ts` — day-by-day plan generator (`planFor`, `KEY` dates, `MACROS`, week helpers).
- `src/lib/game.ts` — habit score, XP, levels, streaks/freezes, jar, badges, rewards, series for charts, Riegel prediction.
- `src/lib/data.ts` — Supabase reads + **demo mode** (no env vars → generated data; `DEMO_TODAY=YYYY-MM-DD`).
- `src/lib/load.ts` — `getApp()` = data + computed game, `cache()`d per request (layout and page share it).
- `src/app/actions.ts` — all writes (server actions, validated). `saveDay` upserts partial patches.
- `src/app/page.tsx` — the home (umbrella). `src/app/42k/*` — Today, Progress (+ check-ins), Train (lift cards, PRs, running records), Rewards, Plan (= "the
  road": next stop, stations, long-run elevation, then week by week), More (settings, behind a gear on phones). `src/components/QuickLog.tsx` autosaves (700 ms debounce).
- `src/lib/schedule.ts` (pure, tested) + `src/lib/calendar.ts` + `src/app/api/calendar/plan` + `src/lib/gcalScript.ts` —
  Google Calendar planner (see above). No Telegram any more (he doesn't use it; removed 2 Dec).
- `supabase/schema.sql` — tables + grants + RLS ("own rows" policy on every table). Re-runnable.

## Conventions

- Dates are `"YYYY-MM-DD"` strings; math in UTC via `src/lib/dates.ts`. JS weekday: 0 = Sun … 6 = Sat.
- Files in `src/lib` that tests import use explicit `.ts` import paths and no enums/namespaces
  (tests run with `node --experimental-strip-types`).
- Next.js 15 App Router, React 19, Tailwind 4 (`@theme` tokens in `globals.css`), Recharts 3. Server components by default.
- Mobile-first; check new UI at phone width (Pixel 7) and at 1440 px desktop.

## Commands

```bash
npm run dev          # demo mode if .env.local has no Supabase keys
npm test             # plan + scoring tests
npm run typecheck
npm run build
```

Deploy: push to `main` → Vercel production (functions in `fra1`, next to Supabase Frankfurt). Other branches/PRs get
preview URLs. Env vars: see `.env.example`.

## Backlog ideas

Strava sync for runs · exact iftar times in Ramadan for the planner
(Aladhan API) · Ironman phase after the summer (bike + swim).
