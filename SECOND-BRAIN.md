# The second brain — reminder for later

One website for my whole life: a **home** at `/` and a **room** (portal) per part of it, each with its own look.
42k is the first room and lives at `/42k`; **money** went live at `/money` on 3 Dec 2026. Collected on 2 Dec 2026 —
the other rooms are ideas.

> The rule: **one room at a time.** The way a second brain fails is that building the system becomes the hobby
> and the reading, the cello and the stories never happen. During the marathon block, build little.

## The rooms

| Room | What it holds | Look |
| --- | --- | --- |
| **42k** (live) | training, diet, habits, PRs, calendar planner | dark fog, the night road |
| **read** (live) | books, audiobooks, podcasts, the highlights vault | "dried wing": crimson, wine, taupe, parchment (his pick, 3 Dec) |
| **life** (live) | a moment a day + the story workshop | "lamp-lit desk": walnut at night, cream paper, ink, ribbon red (29 Dec) |
| **cello** (live) | the Greenberg listening path, cards, quizzes, ear; practice later | "oxblood" dark academia: oxblood, ink, candle gilt, handwritten manuscripts (his pick, 30 Dec) |
| **money** (live) | payday jars, the weekly casual limit, goals, the car check | "autumn ride": bottle green, rust leaves, wicker tan, cream, a little chrome (his pick, 3 Dec) |

## The home page (`/`)

The real value is not the rooms, it's one **today** across all of them: today's training, the day's sentence, one old
highlight to reread, ten minutes of cello. The rooms are where you go to dig in.

## Ideas per room

### read — highlights vault
- Later (his idea, 3 Dec): community reading — share a candle session (pages, minutes) like a Strava activity; no route,
  so it's about how much you read, not how it's measured.
- Save highlights from books, audiobooks and podcasts from the phone in a few seconds.
- Resurface 3 a day, spaced out over time, so they're actually remembered.
- Best highlights become quote cards in 42k (I said I'd bring my own quotes — this is where they come from).
- Reading log: title + minutes; finished books on a shelf. Friday long runs (2–4 h by Feb) = an audiobook every
  couple of weeks; the run home = podcasts.

### life — Homework for Life + a story workshop
From *Storyworthy* (Matthew Dicks): every day gets a date and one sentence, so no day is lost.
- **Log:** 10 seconds, one sentence. Small on purpose.
- **Weekly mining (Saturday):** look over the week's sentences — which one has a moment in it? → story bank.
- **Workshop, one story at a time** — an *editor* that asks questions and marks what's missing. **Not a ghostwriter:**
  I rewrite, so I become the storyteller. Every version kept, to see the growth.
  - the five-second moment: what changed, what did I realise?
  - start opposite to the end
  - stakes: the elephant (say early what it's about), breadcrumbs, the hourglass (slow down before the moment),
    the crystal ball (a prediction to wait on)
  - the dinner test: would I tell it this way at dinner?
  - "but / therefore", never "and then" (Trey Parker & Matt Stone) — easy to flag in a draft
  - open a curiosity gap (Loewenstein); concrete detail and present tense pull people in
- **Tell it out loud:** record, transcribe, time it (Moth-style stories run ~5 min). Practice for Qafza too.
- Privacy: the most personal data I'd ever store. Private Supabase, and any AI feedback only when I press a button.
- 42k already has a notes field per day — the sentence can live there until this room exists. Race day becomes a story.

### cello
- Until the room exists: a **side quest in 42k** — bonus XP, never part of the green day, sessions count from 10 min,
  natural slots Thursday (rest day) and Saturday after meal prep. Tie it to the cello reward: the new cello needs
  practice hours too (e.g. 20 h by summer).
- **Live 14 Dec 2026, knowledge first:** the 120-lecture Greenberg path, flashcards, quizzes, passport, name that
  piece, form maps, stories, ear trainer (see CLAUDE.md). The practice side below comes later.
- The room: tuner (pitch detection with the Web Audio API), metronome, timer, pieces marked learning / polished /
  ready, a 30-second recording each week to hear the progress. Real frontend problems — good workshop material.

### money
**Live at `/money` since 3 Dec 2026** (week · jars · plan). It replaces the **Money 2027** Claude Sheet, which stays as
the snapshot it was planned in. Personal amounts live only in the database (seeded once by hand), never in this repo —
demo mode uses made-up round numbers. Built: everything below except the subscriptions yearly/quarterly check and the
Saturday money check-in.
- **Payday cycle (27th → 26th):** money in, fixed bills ticked off as they go out, what's left for the cycle.
- **The weekly casual limit (his rule, it works):** 50 JD a week, **Sunday → Saturday**, for eating out, friends,
  dates, fun — groceries don't count. Log a spend in two taps from the phone; the meter shows "40 of 50 left". Last
  week's leftover is offered to a jar ("bank it"). Weeks count from the first casual spend.
- **Jars (sinking funds):** one per goal (shoes, watch, Hungary, license, swimming, cello, Jazzmaster, car), filled on
  payday. 42k rewards show **earned** (the milestone) and **funded** (the jar) — buy only when both are true, cash.
- **Qafza money:** each payment logged and split on arrival (mostly to goals), never into the monthly baseline.
- **Emergency fund:** shown on its own, never mixed with goals.
- **Subscriptions:** yearly cost and a quarterly "still worth it?" check.
- **Car check:** installment + fuel + insurance + fees + maintenance vs today's commute, before signing anything.
- **Saturday money check-in (2 minutes):** after meal prep, beside the week poster.

## Outside the house (ideas)
- **Qafza workshop companion:** live polls and quizzes, self-checking code challenges, attendance, a gallery of
  student projects. Saves Sun/Tue prep; could become something Qafza uses.
- **A dev blog** about building all this (three.js shaders, the Apps Script calendar bridge, the planner) —
  the cheapest portfolio, and each post is half a workshop.

## How it's built
- **One Next.js app**, one deployment, one Supabase project, one login. Each room is a route (`/42k`, `/read`,
  `/life`, `/cello`, `/money`) with **its own layout** → its own colours, fonts and background, on shared building
  blocks (spacing, buttons, cards) so it feels like one house with different rooms.
- **Each room keeps its own data and rules.** XP can roll up to one level, but no room can punish another:
  a skipped cello session never breaks the 42k streak.
- Rooms link up: the long run suggests the current audiobook, race day pulls the daily sentences into a story draft,
  highlights feed the quote cards.

## Order
1. ✅ Home page + 42k moved into its room (2 Dec 2026).
2. ✅ **read** — MVP live 3 Dec 2026 (life still to come; it can borrow highlights).
3. ✅ **cello** — knowledge side live 14 Dec 2026 (Greenberg path, cards, quizzes, 10 ideas); the practice side after the marathon.
4. ✅ **money** — moved up on his ask; live 3 Dec 2026.
5. ✅ **2027** — goals, milestones and the Saturday review, MVP live 22 Dec 2026 ("night almanac" star chart).
6. ✅ **life** — moments, the story coach, shaping, versions, rehearsal, library, the Saturday look-back; live 29 Dec 2026.
